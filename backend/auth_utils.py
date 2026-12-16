# backend/auth_utils.py
import time
from functools import wraps
from flask import jsonify, request
from flask_jwt_extended import create_access_token, verify_jwt_in_request, get_jwt, get_jwt_identity
from extensions import db
from models import Usuario, ROLES, ROLES_TALLER, modo_interno_activo

# Vida máxima de una sesión: aunque se siga renovando el token, a las 12 horas
# de haber iniciado sesión hay que volver a entrar.
SESION_MAXIMA_SEG = 12 * 60 * 60


def get_current_user():
    """Devuelve el Usuario dueño del token actual (o None)."""
    user_id = get_jwt_identity()
    if user_id is None:
        return None
    return db.session.get(Usuario, int(user_id))


def crear_token(user, inicio=None):
    """Token de acceso con la versión de sesión de la cuenta ("tv") y la hora en
    que se inició sesión ("inicio"), que no cambia al renovar."""
    return create_access_token(
        identity=str(user.id),
        additional_claims={"tv": user.token_version or 0, "inicio": int(inicio or time.time())},
    )


def inicio_de_sesion():
    """Hora (epoch) en que se inició la sesión del token actual."""
    claims = get_jwt()
    return int(claims.get("inicio") or claims.get("iat") or 0)


# Aviso para las cuentas de área mientras el sistema está en operación interna
def msg_modo_interno():
    from textos import texto
    return ("El acceso de las áreas está suspendido temporalmente. "
            f"Para reportar una falla acude a la {texto('coordinacion')}.")

# Lo único que puede hacer una cuenta con contraseña temporal: cambiarla
PERMITIDO_SIN_CAMBIAR_PASSWORD = {"auth.me", "auth.renovar", "auth.cambiar_password"}


def role_required(*roles):
    """
    Exige un token válido, que el usuario exista y siga activo,
    que la sesión no se haya cerrado (cambio de contraseña, desactivación…)
    y (si se indican roles) que tenga uno de ellos.

    Uso:
        @role_required()                     # personal del taller (admin o mecánico)
        @role_required("admin")              # solo admin
        @role_required("area")               # solo cuentas de área
        @role_required(*ROLES)               # cualquier cuenta activa
    """
    roles = roles or ROLES_TALLER
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = get_current_user()
            if not user or not user.activo or user.role not in ROLES:
                # 401 → el frontend cierra la sesión
                return jsonify({"msg": "Sesión no válida"}), 401
            # Tokens anteriores a un cambio de contraseña, desactivación o cambio de rol
            if get_jwt().get("tv", 0) != (user.token_version or 0):
                return jsonify({"msg": "Tu sesión se cerró. Inicia sesión de nuevo."}), 401
            # Operación interna: las cuentas de área no pueden usar el sistema
            # (401 → el frontend cierra la sesión y muestra el aviso)
            if user.role == "area" and modo_interno_activo():
                return jsonify({"msg": msg_modo_interno(), "codigo": "modo_interno"}), 401
            if user.role not in roles:
                return jsonify({"msg": "No tienes permiso para esta acción"}), 403
            if user.debe_cambiar_password and request.endpoint not in PERMITIDO_SIN_CAMBIAR_PASSWORD:
                return jsonify({
                    "msg": "Antes de continuar debes cambiar tu contraseña",
                    "codigo": "cambiar_password",
                }), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorator
