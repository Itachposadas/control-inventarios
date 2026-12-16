# backend/routes/catalogos.py
# Catálogos y listas (ver catalogos.py).
#   GET /api/catalogos          → {catalogos: {clave: datos}} (público)
#   GET /api/catalogos/detalle  → superusuario: además quién hizo el último cambio
#   PUT /api/catalogos          → superusuario: {clave: datos | null}. null o igual
#                                 al predeterminado regresa al original.
import json
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import CatalogoSistema, utcnow, _iso, _nombre_usuario
from catalogos import PREDETERMINADOS, validar, catalogos_vigentes

catalogos_bp = Blueprint("catalogos", __name__, url_prefix="/api/catalogos")


def _respuesta(con_detalle=False):
    data = {"catalogos": catalogos_vigentes()}
    if con_detalle:
        ultimo = CatalogoSistema.query.order_by(CatalogoSistema.updated_at.desc()).first()
        data["actualizado_por"] = _nombre_usuario(ultimo.actualizado_por) if ultimo else None
        data["actualizado_at"] = _iso(ultimo.updated_at) if ultimo else None
    return data


@catalogos_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@catalogos_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    return jsonify(_respuesta(con_detalle=True)), 200


@catalogos_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    if not isinstance(data, dict) or not data:
        return jsonify({"msg": "No se recibió ningún catálogo"}), 400

    limpios = {}
    for clave, datos in data.items():
        if clave not in PREDETERMINADOS:
            return jsonify({"msg": f"Catálogo desconocido: {clave}"}), 400
        if datos is None:  # regresar al original (pasa por las mismas reglas)
            datos = json.loads(json.dumps(PREDETERMINADOS[clave]))
        datos, error = validar(clave, datos)
        if error:
            return jsonify({"msg": error}), 400
        # Conceptos agregados y ya guardados: no se borran (los servicios que los
        # marcaron perderían su nombre); solo se pueden desactivar
        if clave == "checklist":
            antes = {i["key"] for i in catalogos_vigentes()["checklist"]}
            if antes - {i["key"] for i in datos}:
                return jsonify({"msg": "Los conceptos ya guardados no se pueden borrar; desactívalos"}), 400
        limpios[clave] = None if datos == PREDETERMINADOS[clave] else datos

    user = get_current_user()
    for clave, datos in limpios.items():
        r = db.session.get(CatalogoSistema, clave)
        if datos is None:
            if r:
                db.session.delete(r)
            continue
        texto = json.dumps(datos, ensure_ascii=False)
        if r is None:
            db.session.add(CatalogoSistema(clave=clave, datos=texto, actualizado_por_id=user.id))
        elif r.datos != texto:
            r.datos = texto
            r.actualizado_por_id = user.id
            r.updated_at = utcnow()
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200
