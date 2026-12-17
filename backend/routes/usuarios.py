# backend/routes/usuarios.py
import secrets
from flask import Blueprint, request, jsonify
from flask_jwt_extended import get_jwt_identity
from seguridad import error_password
from validacion import texto, es_email, es_usuario
from auth_utils import role_required, get_current_user
from extensions import db
from models import Usuario, Rol, Solicitud, SolicitudEvento, Prestamo, PeticionServicio, Vehiculo, ROLES
import limites

usuarios_bp = Blueprint("usuarios", __name__, url_prefix="/api/usuarios")


def _resolver_rol(data, role_actual="mecanico"):
    """
    Devuelve (role, rol_id) a partir del payload. Con rol_id, el permiso se
    toma del rol base de ese Rol; si no, se usa "role" (admin/mecanico).
    Lanza ValueError si el rol no es válido.
    """
    rol_id = data.get("rol_id")
    if rol_id:
        try:
            rol = db.session.get(Rol, int(rol_id))
        except (TypeError, ValueError):
            raise ValueError("Rol inválido")
        if not rol:
            raise ValueError("Rol inválido")
        return rol.base, rol.id
    role = data.get("role", role_actual)
    if role not in ROLES:
        raise ValueError("Rol inválido")
    # Solo un superusuario puede dar el rol de superusuario
    if role == "superusuario" and role != role_actual and not _es_super():
        raise ValueError("Rol inválido")
    return role, None


def _es_super():
    return get_current_user().role == "superusuario"


def _visible(user):
    """Las cuentas de superusuario solo las ve y las modifica otro superusuario."""
    return user is not None and (user.role != "superusuario" or _es_super())


def _resolver_area(role, data, area_actual=None):
    """Área de una cuenta de área (debe existir en el catálogo). Las demás cuentas no llevan área."""
    if role != "area":
        return None
    area = texto(data.get("area") if "area" in data else area_actual) or ""
    if not area:
        raise ValueError("Elige el área de la cuenta")
    if not Vehiculo.query.filter(Vehiculo.area == area).first():
        raise ValueError("Esa área no tiene vehículos registrados")
    return area


ERROR_USUARIO = (
    "El nombre de usuario debe tener de 3 a 50 caracteres: letras sin acentos, "
    "números, punto, guion o guion bajo (sin espacios)"
)


# ─── Listar usuarios ───
@usuarios_bp.route("", methods=["GET"])
@usuarios_bp.route("/", methods=["GET"])
@role_required("admin", "superusuario")
def listar_usuarios():
    q = (request.args.get("q") or "").strip()
    role = (request.args.get("role") or "").strip()
    activo = request.args.get("activo")

    query = Usuario.query
    if not _es_super():
        query = query.filter(Usuario.role != "superusuario")

    if role:
        query = query.filter(Usuario.role == role)
    if activo is not None and activo != "":
        query = query.filter(Usuario.activo == (activo == "true"))
    if q:
        like = f"%{q}%"
        query = query.filter(
            db.or_(
                Usuario.username.like(like),
                Usuario.email.like(like),
                Usuario.nombre_completo.like(like),
            )
        )

    items = query.order_by(Usuario.created_at.desc()).all()
    return jsonify([u.to_dict() for u in items]), 200


# ─── Obtener un usuario ───
@usuarios_bp.route("/<int:user_id>", methods=["GET"])
@role_required("admin", "superusuario")
def obtener_usuario(user_id):
    user = db.session.get(Usuario, user_id)
    if not _visible(user):
        return jsonify({"msg": "Usuario no encontrado"}), 404
    return jsonify(user.to_dict()), 200


# ─── Crear usuario ───
@usuarios_bp.route("", methods=["POST"])
@usuarios_bp.route("/", methods=["POST"])
@role_required("admin", "superusuario")
def crear_usuario():
    data = request.get_json() or {}

    username = texto(data.get("username")) or ""
    email = (texto(data.get("email")) or "").lower() or None
    password = data.get("password") or ""
    nombre_completo = texto(data.get("nombre_completo")) or ""

    # Validaciones
    if not username or not password:
        return jsonify({"msg": "Usuario y contraseña son obligatorios"}), 400
    if not es_usuario(username):
        return jsonify({"msg": ERROR_USUARIO}), 400
    if email and not es_email(email):
        return jsonify({"msg": "Escribe un correo válido (ej. nombre@atlacomulco.gob.mx)"}), 400
    if not isinstance(password, str):
        return jsonify({"msg": "Contraseña inválida"}), 400
    error = error_password(password, username)
    if error:
        return jsonify({"msg": error}), 400
    try:
        role, rol_id = _resolver_rol(data)
        area = _resolver_area(role, data)
    except ValueError as e:
        return jsonify({"msg": str(e)}), 400
    # El correo solo es opcional en las cuentas de área
    if not email and role != "area":
        return jsonify({"msg": "El email es obligatorio"}), 400

    # Duplicados
    if Usuario.query.filter(Usuario.username == username).first():
        return jsonify({"msg": "Ese nombre de usuario ya existe"}), 409
    if email and Usuario.query.filter(Usuario.email == email).first():
        return jsonify({"msg": "Ese email ya existe"}), 409

    user = Usuario(
        username=username,
        email=email,
        role=role,
        rol_id=rol_id,
        area=area,
        nombre_completo=nombre_completo or None,
        activo=True,
        # La contraseña la pone el admin: el usuario la cambia al entrar por primera vez
        debe_cambiar_password=True,
    )
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    return jsonify(user.to_dict()), 201


# ─── Editar usuario ───
@usuarios_bp.route("/<int:user_id>", methods=["PUT"])
@role_required("admin", "superusuario")
def editar_usuario(user_id):
    user = db.session.get(Usuario, user_id)
    if not _visible(user):
        return jsonify({"msg": "Usuario no encontrado"}), 404

    data = request.get_json() or {}

    # No permitir que se cambie el username si ya existe en otro user
    if "username" in data:
        nuevo = texto(data["username"])
        if nuevo and nuevo != user.username:
            if not es_usuario(nuevo):
                return jsonify({"msg": ERROR_USUARIO}), 400
            if Usuario.query.filter(Usuario.username == nuevo).first():
                return jsonify({"msg": "Ese nombre de usuario ya existe"}), 409
            user.username = nuevo

    if "email" in data:
        nuevo = (texto(data["email"]) or "").lower() or None
        if nuevo != user.email:
            if nuevo and not es_email(nuevo):
                return jsonify({"msg": "Escribe un correo válido (ej. nombre@atlacomulco.gob.mx)"}), 400
            if nuevo and Usuario.query.filter(Usuario.email == nuevo).first():
                return jsonify({"msg": "Ese email ya existe"}), 409
            user.email = nuevo  # vacío solo se acepta si termina siendo cuenta de área (ver abajo)

    if "nombre_completo" in data:
        user.nombre_completo = texto(data["nombre_completo"])

    es_uno_mismo = user.id == int(get_jwt_identity())

    if "role" in data or "rol_id" in data or "area" in data:
        try:
            role, rol_id = _resolver_rol(data, user.role)
            area = _resolver_area(role, data, user.area)
        except ValueError as e:
            return jsonify({"msg": str(e)}), 400
        # Nadie se cambia su propio rol (perdería el acceso a esta pantalla)
        if es_uno_mismo and role != user.role:
            return jsonify({"msg": "No puedes cambiar tu propio rol"}), 400
        # Cambio de permisos: las sesiones abiertas se cierran para que tomen los nuevos
        if (role, area) != (user.role, user.area) and not es_uno_mismo:
            user.cerrar_sesiones()
        user.role = role
        user.rol_id = rol_id
        user.area = area

    if "activo" in data:
        # Solo true o false reales: bool("false") sería True y activaría la cuenta
        if not isinstance(data["activo"], bool):
            db.session.rollback()
            return jsonify({"msg": "El estado de la cuenta debe ser activo o inactivo"}), 400
        if es_uno_mismo and not data["activo"]:
            db.session.rollback()
            return jsonify({"msg": "No puedes desactivar tu propia cuenta"}), 400
        if user.activo and not data["activo"]:
            user.cerrar_sesiones()
        user.activo = data["activo"]

    if not user.email and user.role != "area":
        db.session.rollback()
        return jsonify({"msg": "El email es obligatorio"}), 400

    # Cambiar contraseña (opcional). Si el admin la cambia a otra persona es
    # temporal: se le pedirá cambiarla al entrar. También desbloquea la cuenta.
    if data.get("password"):
        if not isinstance(data["password"], str):
            db.session.rollback()
            return jsonify({"msg": "Contraseña inválida"}), 400
        error = error_password(data["password"], user.username)
        if error:
            db.session.rollback()
            return jsonify({"msg": error}), 400
        user.set_password(data["password"])
        user.debe_cambiar_password = not es_uno_mismo
        user.intentos_fallidos = 0
        user.bloqueado_hasta = None
        # Contraseña nueva: quien tuviera la sesión abierta con la anterior queda fuera
        if not es_uno_mismo:
            user.cerrar_sesiones()
        _desbloquear(user)

    # Desbloquear una cuenta bloqueada por intentos fallidos
    if data.get("desbloquear") is True:
        user.intentos_fallidos = 0
        user.bloqueado_hasta = None
        _desbloquear(user)

    db.session.commit()
    return jsonify(user.to_dict()), 200


# ─── Restablecer contraseñas de varias cuentas (solo superusuario) ───
# Para entregar el sistema o reiniciar accesos: pone una contraseña temporal a
# todas las cuentas activas de los roles elegidos (nunca a superusuarios ni a la
# propia). Devuelve las contraseñas UNA sola vez para imprimirlas en el PDF.
ROLES_RESTABLECER = ("admin", "mecanico", "area")
_LETRAS = "abcdefghjkmnpqrstuvwxyz"  # sin i, l, o: no se confunden al leer
_DIGITOS = "23456789"                # sin 0 ni 1


def _password_temporal(usuario):
    while True:
        pw = "".join(secrets.choice(_LETRAS) for _ in range(4)) + "-" + "".join(secrets.choice(_DIGITOS) for _ in range(4))
        if not error_password(pw, usuario):
            return pw


@usuarios_bp.route("/restablecer-contrasenas", methods=["POST"])
@role_required("superusuario")
def restablecer_contrasenas():
    data = request.get_json() or {}
    roles = data.get("roles")
    if not isinstance(roles, list) or not roles or any(r not in ROLES_RESTABLECER for r in roles):
        return jsonify({"msg": "Elige a qué cuentas se les cambia la contraseña"}), 400
    modo = data.get("modo")
    if modo not in ("distinta", "misma"):
        return jsonify({"msg": "Elige cómo se asignan las contraseñas"}), 400

    yo = get_current_user()
    cuentas = (
        Usuario.query.filter(Usuario.role.in_(roles), Usuario.activo.is_(True), Usuario.id != yo.id)
        .order_by(Usuario.role, Usuario.area, Usuario.username)
        .all()
    )
    if not cuentas:
        return jsonify({"msg": "No hay cuentas activas con esos roles"}), 400

    comun = None
    if modo == "misma":
        comun = data.get("password")
        if not isinstance(comun, str) or not comun:
            return jsonify({"msg": "Escribe la contraseña que tendrán todas las cuentas"}), 400
        error = error_password(comun)
        if error:
            return jsonify({"msg": error}), 400
        for u in cuentas:
            if error_password(comun, u.username):
                return jsonify({"msg": f"La contraseña no debe contener el nombre de usuario (cuenta {u.username})"}), 400

    resultado = []
    for u in cuentas:
        pw = comun or _password_temporal(u.username)
        u.set_password(pw)
        u.debe_cambiar_password = True
        u.intentos_fallidos = 0
        u.bloqueado_hasta = None
        u.cerrar_sesiones()
        _desbloquear(u)
        resultado.append({
            "username": u.username,
            "nombre_completo": u.nombre_completo,
            "role": u.role,
            "area": u.area,
            "password": pw,
        })
    db.session.commit()
    return jsonify({"cuentas": resultado}), 200


def _desbloquear(user):
    """Borra los intentos fallidos de la cuenta desde cualquier dirección."""
    for ident in filter(None, (user.username, user.email)):
        limites.olvidar_prefijo(f"login-fallo:{ident.lower()}:")


# ─── Eliminar usuario ───
@usuarios_bp.route("/<int:user_id>", methods=["DELETE"])
@role_required("admin", "superusuario")
def eliminar_usuario(user_id):
    current_id = int(get_jwt_identity())

    # No permitir que un admin se elimine a sí mismo
    if user_id == current_id:
        return jsonify({"msg": "No puedes eliminar tu propio usuario"}), 400

    user = db.session.get(Usuario, user_id)
    if not _visible(user):
        return jsonify({"msg": "Usuario no encontrado"}), 404

    # Si ya participó en solicitudes, borrarlo rompería el historial
    tiene_historial = (
        Solicitud.query.filter(
            (Solicitud.mecanico_id == user.id) | (Solicitud.creado_por_id == user.id)
        ).first()
        or SolicitudEvento.query.filter_by(usuario_id=user.id).first()
        or Prestamo.query.filter_by(registrado_por_id=user.id).first()
        or PeticionServicio.query.filter(
            (PeticionServicio.creado_por_id == user.id) | (PeticionServicio.atendida_por_id == user.id)
        ).first()
    )
    if tiene_historial:
        return jsonify({
            "msg": "No se puede eliminar: el usuario tiene solicitudes o préstamos registrados. "
                   "Desactívalo en su lugar."
        }), 409

    db.session.delete(user)
    db.session.commit()
    return jsonify({"msg": "Usuario eliminado"}), 200