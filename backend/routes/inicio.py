# backend/routes/inicio.py
# Página de inicio (ver inicio.py).
#   GET /api/inicio          → {inicio} (público: lo usan el inicio, su barra y el pie)
#   GET /api/inicio/detalle  → superusuario: además el original y quién lo cambió
#   PUT /api/inicio          → superusuario: {inicio} completo, o {original: true} para regresar al original
import json
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import PaginaInicio, utcnow, _iso, _nombre_usuario
from inicio import PREDETERMINADO, validar, inicio_vigente

inicio_bp = Blueprint("inicio", __name__, url_prefix="/api/inicio")


def _respuesta(con_detalle=False):
    data = {"inicio": inicio_vigente()}
    if con_detalle:
        r = db.session.get(PaginaInicio, 1)
        data["original"] = PREDETERMINADO
        data["actualizado_por"] = _nombre_usuario(r.actualizado_por) if r else None
        data["actualizado_at"] = _iso(r.updated_at) if r else None
    return data


@inicio_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@inicio_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    return jsonify(_respuesta(con_detalle=True)), 200


@inicio_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    r = db.session.get(PaginaInicio, 1)
    if data.get("original") is True:
        if r:
            db.session.delete(r)
            db.session.commit()
        return jsonify(_respuesta(con_detalle=True)), 200

    datos, error = validar(data.get("inicio"))
    if error:
        return jsonify({"msg": error}), 400
    user = get_current_user()
    if datos == PREDETERMINADO:
        if r:
            db.session.delete(r)
    elif r is None:
        db.session.add(PaginaInicio(id=1, datos=json.dumps(datos, ensure_ascii=False), actualizado_por_id=user.id))
    else:
        r.datos = json.dumps(datos, ensure_ascii=False)
        r.actualizado_por_id = user.id
        r.updated_at = utcnow()
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200
