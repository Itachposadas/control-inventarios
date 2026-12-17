# backend/routes/colores.py
# Colores del sistema (ver colores.py).
#   GET /api/colores          → {colores} (público: se aplican antes de iniciar sesión)
#   GET /api/colores/detalle  → superusuario: además el original y quién lo cambió
#   PUT /api/colores          → superusuario: {colores} completo, o {original: true} para regresar al original
import json
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import ColoresSistema, utcnow, _iso, _nombre_usuario
from colores import PREDETERMINADO, validar, colores_vigentes

colores_bp = Blueprint("colores", __name__, url_prefix="/api/colores")


def _respuesta(con_detalle=False):
    data = {"colores": colores_vigentes()}
    if con_detalle:
        r = db.session.get(ColoresSistema, 1)
        data["original"] = PREDETERMINADO
        data["actualizado_por"] = _nombre_usuario(r.actualizado_por) if r else None
        data["actualizado_at"] = _iso(r.updated_at) if r else None
    return data


@colores_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@colores_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    return jsonify(_respuesta(con_detalle=True)), 200


@colores_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    r = db.session.get(ColoresSistema, 1)
    if data.get("original") is True:
        if r:
            db.session.delete(r)
            db.session.commit()
        return jsonify(_respuesta(con_detalle=True)), 200

    datos, error = validar(data.get("colores"))
    if error:
        return jsonify({"msg": error}), 400
    user = get_current_user()
    if datos == PREDETERMINADO:
        if r:
            db.session.delete(r)
    elif r is None:
        db.session.add(ColoresSistema(id=1, datos=json.dumps(datos, ensure_ascii=False), actualizado_por_id=user.id))
    else:
        r.datos = json.dumps(datos, ensure_ascii=False)
        r.actualizado_por_id = user.id
        r.updated_at = utcnow()
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200
