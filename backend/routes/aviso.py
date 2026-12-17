# backend/routes/aviso.py
# Aviso de privacidad (ver aviso.py).
#   GET /api/aviso          → {aviso} (público: lo muestra /aviso-privacidad)
#   GET /api/aviso/detalle  → superusuario: además el original y quién lo cambió
#   PUT /api/aviso          → superusuario: {aviso} completo, o {original: true} para regresar al original
import json
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import AvisoPrivacidad, utcnow, _iso, _nombre_usuario
from aviso import PREDETERMINADO, validar, aviso_vigente

aviso_bp = Blueprint("aviso", __name__, url_prefix="/api/aviso")


def _respuesta(con_detalle=False):
    data = {"aviso": aviso_vigente()}
    if con_detalle:
        r = db.session.get(AvisoPrivacidad, 1)
        data["original"] = PREDETERMINADO
        data["actualizado_por"] = _nombre_usuario(r.actualizado_por) if r else None
        data["actualizado_at"] = _iso(r.updated_at) if r else None
    return data


@aviso_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@aviso_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    return jsonify(_respuesta(con_detalle=True)), 200


@aviso_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    r = db.session.get(AvisoPrivacidad, 1)
    if data.get("original") is True:
        if r:
            db.session.delete(r)
            db.session.commit()
        return jsonify(_respuesta(con_detalle=True)), 200

    datos, error = validar(data.get("aviso"))
    if error:
        return jsonify({"msg": error}), 400
    user = get_current_user()
    if datos == PREDETERMINADO:
        if r:
            db.session.delete(r)
    elif r is None:
        db.session.add(AvisoPrivacidad(id=1, datos=json.dumps(datos, ensure_ascii=False), actualizado_por_id=user.id))
    else:
        r.datos = json.dumps(datos, ensure_ascii=False)
        r.actualizado_por_id = user.id
        r.updated_at = utcnow()
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200
