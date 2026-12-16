# backend/routes/configuracion.py
# Configuración del sistema (solo admin): modo de funcionamiento.
#   Operación normal: todo como siempre (las áreas envían sus solicitudes).
#   Operación interna: solo administración y parque vehicular usan el sistema;
#   las cuentas de área no pueden entrar y parque vehicular captura registros
#   directos de cada unidad. Al volver a la normal no se toca ningún registro.
from flask import Blueprint, request, jsonify
from extensions import db
from models import ConfiguracionSistema, CambioConfiguracion, utcnow, _iso, _nombre_usuario
from auth_utils import role_required, get_current_user

configuracion_bp = Blueprint("configuracion", __name__, url_prefix="/api/configuracion")

HISTORIAL_MAX = 20


def _estado(con_historial=False):
    conf = db.session.get(ConfiguracionSistema, 1)
    data = {
        "modo_interno": bool(conf and conf.modo_interno),
        "actualizado_por": _nombre_usuario(conf.actualizado_por) if conf else None,
        "actualizado_at": _iso(conf.updated_at) if conf else None,
    }
    if con_historial:
        cambios = (CambioConfiguracion.query
                   .order_by(CambioConfiguracion.created_at.desc(), CambioConfiguracion.id.desc())
                   .limit(HISTORIAL_MAX).all())
        data["historial"] = [c.to_dict() for c in cambios]
    return data


@configuracion_bp.route("", methods=["GET"])
@role_required("admin", "mecanico")
def obtener():
    """Modo actual. El admin recibe además el historial de cambios."""
    return jsonify(_estado(con_historial=get_current_user().role == "admin")), 200


@configuracion_bp.route("", methods=["PUT"])
@role_required("admin")
def cambiar():
    """{modo_interno: true | false}"""
    data = request.get_json() or {}
    if not isinstance(data.get("modo_interno"), bool):
        return jsonify({"msg": "Indica si la operación interna queda activa o no"}), 400
    user = get_current_user()
    nuevo = data["modo_interno"]

    conf = db.session.get(ConfiguracionSistema, 1)
    if not conf:
        conf = ConfiguracionSistema(id=1, modo_interno=False)
        db.session.add(conf)
    if conf.modo_interno != nuevo:
        conf.modo_interno = nuevo
        conf.actualizado_por_id = user.id
        conf.updated_at = utcnow()
        db.session.add(CambioConfiguracion(modo_interno=nuevo, usuario_id=user.id))
    db.session.commit()
    return jsonify(_estado(con_historial=True)), 200


@configuracion_bp.route("/publico", methods=["GET"])
def publico():
    """Sin sesión: la página de inicio avisa si el sistema está en operación interna."""
    conf = db.session.get(ConfiguracionSistema, 1)
    return jsonify({"modo_interno": bool(conf and conf.modo_interno)}), 200
