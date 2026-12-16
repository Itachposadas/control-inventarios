# backend/routes/auth.py
#
# Protección del inicio de sesión:
#  - Límite por dirección IP: 20 intentos por minuto y 100 por hora, sin importar
#    la cuenta (frena a quien prueba una contraseña contra muchas cuentas).
#  - Contraseñas fallidas: 5 seguidas para el mismo usuario DESDE LA MISMA
#    dirección la bloquean 15 minutos solo para esa dirección. Un tercero ya no
#    puede dejar sin acceso a la persona desde otro equipo.
#  - Mismo mensaje y mismo tiempo de respuesta exista o no la cuenta, para que
#    no se pueda averiguar qué usuarios existen.
import time

from flask import Blueprint, request, jsonify
from werkzeug.security import check_password_hash, generate_password_hash
from extensions import db
from models import Usuario, utcnow, ROLES, modo_interno_activo
from auth_utils import (
    role_required, get_current_user, crear_token, inicio_de_sesion, SESION_MAXIMA_SEG, msg_modo_interno,
)
from seguridad import error_password, MAX_INTENTOS, TIEMPO_BLOQUEO
import limites

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

# Nota: ya no existe /register público. Las cuentas nuevas las crea
# un administrador desde POST /api/usuarios.

LIMITE_IP_MINUTO = 20
LIMITE_IP_HORA = 100
VENTANA_FALLOS = int(TIEMPO_BLOQUEO.total_seconds())

# Hash de una contraseña cualquiera: si el usuario no existe se compara contra
# este, para tardar lo mismo que con una cuenta real.
_HASH_FALSO = generate_password_hash("cuenta-inexistente-0")

MSG_INVALIDAS = "Usuario o contraseña incorrectos"
MSG_BLOQUEO = ("Demasiados intentos fallidos. Espera {m} minutos e inténtalo de nuevo, "
               "o pide al administrador que desbloquee la cuenta.")


def clave_fallos(identificador, ip):
    return f"login-fallo:{identificador.lower()}:{ip}"


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json() or {}
    identifier = data.get("identifier")
    password = data.get("password")
    identifier = identifier.strip()[:120] if isinstance(identifier, str) else ""
    password = password if isinstance(password, str) else ""

    if not identifier or not password:
        return jsonify({"msg": "Credenciales incompletas"}), 400

    ip = limites.ip_cliente()
    if (limites.excedido(f"login-ip:{ip}", LIMITE_IP_MINUTO, 60)
            or limites.excedido(f"login-ip-h:{ip}", LIMITE_IP_HORA, 3600)):
        return jsonify({"msg": "Demasiados intentos desde este equipo. Espera unos minutos e inténtalo de nuevo."}), 429

    # Fallos de ESTE identificador desde ESTA dirección (exista o no la cuenta)
    fallos_clave = clave_fallos(identifier, ip)
    fallos = limites.contar(fallos_clave, VENTANA_FALLOS)
    minutos = VENTANA_FALLOS // 60
    if fallos >= MAX_INTENTOS:
        return jsonify({"msg": MSG_BLOQUEO.format(m=minutos)}), 429

    user = Usuario.query.filter(
        (Usuario.username == identifier) | (Usuario.email == identifier.lower())
    ).first()

    # Se calcula el hash siempre (cuenta real o falsa): mismo tiempo de respuesta
    if user:
        correcta = user.check_password(password)
    else:
        check_password_hash(_HASH_FALSO, password)
        correcta = False

    if not correcta:
        limites.registrar(fallos_clave)
        fallos += 1
        if user:
            user.intentos_fallidos = (user.intentos_fallidos or 0) + 1
            if fallos >= MAX_INTENTOS:
                # Solo informativo para el administrador (Usuarios → "Cuenta bloqueada");
                # el bloqueo real es por dirección (limite_eventos)
                user.bloqueado_hasta = utcnow() + TIEMPO_BLOQUEO
        db.session.commit()
        if fallos >= MAX_INTENTOS:
            return jsonify({"msg": MSG_BLOQUEO.format(m=minutos)}), 429
        restantes = MAX_INTENTOS - fallos
        if restantes <= 2:
            return jsonify({
                "msg": f"{MSG_INVALIDAS}. "
                       f"{'Te queda 1 intento' if restantes == 1 else f'Te quedan {restantes} intentos'} "
                       "antes de que se bloquee el acceso desde este equipo."
            }), 401
        return jsonify({"msg": MSG_INVALIDAS}), 401

    # A partir de aquí la contraseña es correcta: ya se puede decir el motivo
    if not user.activo:
        return jsonify({"msg": "Cuenta desactivada"}), 403

    if user.role not in ROLES:
        return jsonify({"msg": "Tu rol ya no tiene acceso al sistema"}), 403

    if user.role == "area" and not user.area:
        return jsonify({"msg": "Tu cuenta no tiene un área asignada. Avisa al administrador."}), 403

    # Operación interna: solo administración y parque vehicular entran
    if user.role == "area" and modo_interno_activo():
        return jsonify({"msg": msg_modo_interno(), "codigo": "modo_interno"}), 403

    limites.olvidar(fallos_clave)
    user.intentos_fallidos = 0
    user.bloqueado_hasta = None
    # Contraseñas anteriores a las reglas actuales (ej. 123456): se pide cambiarla
    if error_password(password, user.username):
        user.debe_cambiar_password = True
    user.ultimo_acceso = utcnow()
    db.session.commit()

    return jsonify({"access_token": crear_token(user), "user": user.to_dict()}), 200


@auth_bp.route("/me", methods=["GET"])
@role_required(*ROLES)
def me():
    return jsonify(get_current_user().to_dict()), 200


# ─── Renovar la sesión (el frontend la pide mientras el usuario sigue trabajando) ───
# Conserva la hora de inicio: a las 12 horas hay que volver a iniciar sesión.
@auth_bp.route("/renovar", methods=["POST"])
@role_required(*ROLES)
def renovar():
    inicio = inicio_de_sesion()
    if time.time() - inicio > SESION_MAXIMA_SEG:
        return jsonify({"msg": "Tu sesión llegó a su límite de 12 horas. Inicia sesión de nuevo."}), 401
    return jsonify({"access_token": crear_token(get_current_user(), inicio)}), 200


# ─── Cambiar mi propia contraseña ───
# Cierra las sesiones abiertas en otros equipos y entrega un token nuevo para
# seguir trabajando en este.
@auth_bp.route("/password", methods=["PUT"])
@role_required(*ROLES)
def cambiar_password():
    user = get_current_user()
    data = request.get_json() or {}
    actual = data.get("actual") if isinstance(data.get("actual"), str) else ""
    nueva = data.get("nueva") if isinstance(data.get("nueva"), str) else ""

    if not user.check_password(actual):
        return jsonify({"msg": "La contraseña actual no es correcta"}), 400
    error = error_password(nueva, user.username)
    if error:
        return jsonify({"msg": error}), 400
    if nueva == actual:
        return jsonify({"msg": "La nueva contraseña debe ser distinta a la actual"}), 400

    user.set_password(nueva)
    user.debe_cambiar_password = False
    user.cerrar_sesiones()
    db.session.commit()
    return jsonify({
        "msg": "Contraseña actualizada",
        "user": user.to_dict(),
        "access_token": crear_token(user, inicio_de_sesion()),
    }), 200
