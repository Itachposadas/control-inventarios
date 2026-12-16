# backend/routes/campos.py
# Campos de formularios (ver campos.py).
#   GET /api/campos          → {campos: {formulario: {campo: modo}}} (público)
#   GET /api/campos/detalle  → superusuario: además quién hizo el último cambio
#   PUT /api/campos          → superusuario: {formulario: {campo: modo}}
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import CampoFormulario, utcnow, _iso, _nombre_usuario
from campos import FORMULARIOS, MODOS, modos_vigentes

campos_bp = Blueprint("campos", __name__, url_prefix="/api/campos")


def _respuesta(con_detalle=False):
    data = {"campos": modos_vigentes()}
    if con_detalle:
        ultimo = CampoFormulario.query.order_by(CampoFormulario.updated_at.desc()).first()
        data["actualizado_por"] = _nombre_usuario(ultimo.actualizado_por) if ultimo else None
        data["actualizado_at"] = _iso(ultimo.updated_at) if ultimo else None
    return data


@campos_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@campos_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    return jsonify(_respuesta(con_detalle=True)), 200


@campos_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    if not isinstance(data, dict) or not data:
        return jsonify({"msg": "No se recibió ningún campo"}), 400
    for formulario, campos in data.items():
        if formulario not in FORMULARIOS or not isinstance(campos, dict):
            return jsonify({"msg": f"Formulario desconocido: {formulario}"}), 400
        for campo, modo in campos.items():
            if campo not in FORMULARIOS[formulario]:
                return jsonify({"msg": f"Campo desconocido: {campo}"}), 400
            if modo not in MODOS:
                return jsonify({"msg": "Cada campo debe ser obligatorio, opcional u oculto"}), 400

    user = get_current_user()
    for formulario, campos in data.items():
        for campo, modo in campos.items():
            r = db.session.get(CampoFormulario, (formulario, campo))
            if modo == FORMULARIOS[formulario][campo][1]:  # igual al predeterminado
                if r:
                    db.session.delete(r)
                continue
            if r is None:
                db.session.add(CampoFormulario(formulario=formulario, campo=campo, modo=modo,
                                               actualizado_por_id=user.id))
            elif r.modo != modo:
                r.modo = modo
                r.actualizado_por_id = user.id
                r.updated_at = utcnow()
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200
