# backend/routes/modulos.py
# Módulos del sistema (ver modulos.py).
#   GET /api/modulos   → {modulos: {clave: true/false}} (público: el inicio decide
#                        si muestra la consulta de folio)
#   PUT /api/modulos   → superusuario: {clave: true/false, ...}
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import ModuloSistema, utcnow, _iso, _nombre_usuario
from modulos import MODULOS, modulos_activos

modulos_bp = Blueprint("modulos", __name__, url_prefix="/api/modulos")


def _respuesta(con_detalle=False):
    data = {"modulos": modulos_activos()}
    if con_detalle:
        ultimo = ModuloSistema.query.order_by(ModuloSistema.updated_at.desc()).first()
        data["actualizado_por"] = _nombre_usuario(ultimo.actualizado_por) if ultimo else None
        data["actualizado_at"] = _iso(ultimo.updated_at) if ultimo else None
    return data


@modulos_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@modulos_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    return jsonify(_respuesta(con_detalle=True)), 200


@modulos_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    if not isinstance(data, dict) or not data:
        return jsonify({"msg": "No se recibió ningún módulo"}), 400
    for clave, activo in data.items():
        if clave not in MODULOS:
            return jsonify({"msg": f"Módulo desconocido: {clave}"}), 400
        if not isinstance(activo, bool):
            return jsonify({"msg": "Indica si cada módulo queda encendido o apagado"}), 400

    user = get_current_user()
    for clave, activo in data.items():
        m = db.session.get(ModuloSistema, clave)
        if m is None:
            if activo:
                continue  # sin registro ya está encendido
            db.session.add(ModuloSistema(clave=clave, activo=False, actualizado_por_id=user.id))
        elif m.activo != activo:
            m.activo = activo
            m.actualizado_por_id = user.id
            m.updated_at = utcnow()
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200
