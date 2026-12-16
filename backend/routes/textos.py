# backend/routes/textos.py
# Textos institucionales (ver textos.py).
#   GET /api/textos  → valores vigentes y originales (público: los usan el inicio,
#                      el login y los PDF antes de iniciar sesión)
#   PUT /api/textos  → superusuario: {clave: valor, ...}. Un valor vacío o igual al
#                      original regresa al original.
from flask import Blueprint, request, jsonify
from auth_utils import role_required, get_current_user
from extensions import db
from models import TextoSistema, utcnow, _iso, _nombre_usuario
from textos import PREDETERMINADOS, OPCIONALES, LARGO_MAXIMO, LARGO_DEFAULT, textos_vigentes
from validacion import una_linea

textos_bp = Blueprint("textos", __name__, url_prefix="/api/textos")


def _respuesta(con_detalle=False):
    data = {"textos": textos_vigentes(), "originales": PREDETERMINADOS}
    if con_detalle:
        ultimo = TextoSistema.query.order_by(TextoSistema.updated_at.desc()).first()
        data["actualizado_por"] = _nombre_usuario(ultimo.actualizado_por) if ultimo else None
        data["actualizado_at"] = _iso(ultimo.updated_at) if ultimo else None
    return data


@textos_bp.route("", methods=["GET"])
def obtener():
    return jsonify(_respuesta()), 200


@textos_bp.route("", methods=["PUT"])
@role_required("superusuario")
def guardar():
    data = request.get_json() or {}
    if not isinstance(data, dict) or not data:
        return jsonify({"msg": "No se recibió ningún texto"}), 400

    limpios = {}
    for clave, valor in data.items():
        if clave not in PREDETERMINADOS:
            return jsonify({"msg": f"Texto desconocido: {clave}"}), 400
        if valor is not None and not isinstance(valor, str):
            return jsonify({"msg": "Cada texto debe ser una línea de texto"}), 400
        valor = una_linea(valor) or ""
        largo = LARGO_MAXIMO.get(clave, LARGO_DEFAULT)
        if len(valor) > largo:
            return jsonify({"msg": f"Uno de los textos es demasiado largo (máximo {largo} caracteres)"}), 400
        limpios[clave] = valor

    user = get_current_user()
    for clave, valor in limpios.items():
        actual = db.session.get(TextoSistema, clave)
        # Vacío (en uno obligatorio) o igual al original: se usa el original
        original = (not valor and clave not in OPCIONALES) or valor == PREDETERMINADOS[clave]
        if original:
            if actual:
                db.session.delete(actual)
            continue
        if actual:
            if actual.valor != valor:
                actual.valor = valor
                actual.actualizado_por_id = user.id
                actual.updated_at = utcnow()
        else:
            db.session.add(TextoSistema(clave=clave, valor=valor, actualizado_por_id=user.id))
    db.session.commit()
    return jsonify(_respuesta(con_detalle=True)), 200


@textos_bp.route("/detalle", methods=["GET"])
@role_required("superusuario")
def detalle():
    """Lo mismo que GET /api/textos más quién hizo el último cambio."""
    return jsonify(_respuesta(con_detalle=True)), 200
