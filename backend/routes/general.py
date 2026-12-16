# backend/routes/general.py
# Buscador global y notificaciones (campana) de la barra superior.
from datetime import timedelta
from flask import Blueprint, request, jsonify
from extensions import db
from models import Vehiculo, Solicitud, SolicitudEvento, OrdenCompra, PeticionServicio, ROLES, utcnow
from auth_utils import role_required, get_current_user
from routes.solicitudes import EN_TALLER
from routes.peticiones import servicio_listo, por_vencer
import vigencia
from sqlalchemy.orm import joinedload
from consultas import orden_compra_en_lista, peticion_en_lista

general_bp = Blueprint("general", __name__, url_prefix="/api")

LIMITE = 6
# Cuánto tiempo sigue apareciendo al área un aviso de "entregado" o "no procedió"
DIAS_AVISO_CERRADO = 7


def _nombre_vehiculo(v):
    return v.numero_economico or v.unidad or v.no_inventario


# Solicitudes "nuevas" para parque vehicular: las que llegaron en estas horas y
# todavía no se atienden (avisan en la campana y en el Inicio)
HORAS_NUEVA = 24


# ─── Buscador global ───
@general_bp.route("/buscar", methods=["GET"])
@role_required()
def buscar():
    q = (request.args.get("q") or "").strip()
    if len(q) < 2:
        return jsonify({"vehiculos": [], "solicitudes": []}), 200

    like = f"%{q}%"
    user = get_current_user()

    # El catálogo de vehículos es solo del admin
    vehiculos = [] if user.role != "admin" else (
        Vehiculo.query
        .filter(db.or_(
            Vehiculo.no_inventario.like(like),
            Vehiculo.numero_economico.like(like),
            Vehiculo.placas.like(like),
            Vehiculo.unidad.like(like),
            Vehiculo.serie.like(like),
        ))
        .order_by(Vehiculo.np.asc())
        .limit(LIMITE)
        .all()
    )

    solicitudes = (
        Solicitud.query.join(Vehiculo)
        .filter(db.or_(
            Solicitud.folio.like(like),
            Solicitud.ing_placas.like(like),
        ))
        .order_by(Solicitud.fecha_ingreso.desc())
        .limit(LIMITE)
        .all()
    )

    return jsonify({
        "vehiculos": [
            {
                "id": v.id,
                "nombre": _nombre_vehiculo(v),
                "detalle": " · ".join(filter(None, [v.no_inventario, v.placas, v.area])),
                "estado": v.estado,
            }
            for v in vehiculos
        ],
        "solicitudes": [
            {
                "id": s.id,
                "folio": s.folio,
                "vehiculo": _nombre_vehiculo(s.vehiculo),
                "estado": s.estado,
            }
            for s in solicitudes
        ],
    }), 200


def _notificaciones_area(user):
    """Avisos de la cuenta de un área sobre sus solicitudes: por vencer (falta
    llevar la unidad), listo para entregar, en el taller, y entregado, no procedió
    o vencida (estos tres, solo unos días)."""
    reciente = utcnow() - timedelta(days=DIAS_AVISO_CERRADO)
    peticiones = (
        PeticionServicio.query.join(Vehiculo, PeticionServicio.vehiculo_id == Vehiculo.id)
        .filter(Vehiculo.area == user.area)
        .options(*peticion_en_lista(True))
        .order_by(PeticionServicio.created_at.desc())
        .limit(100)
        .all()
    )
    items = []
    # Unidades con una solicitud más reciente: su cancelación o descarte anterior
    # ya no se avisa (el área la volvió a pedir o la unidad ya está en el taller)
    con_reciente = set()
    for p in peticiones:
        s = p.solicitud
        ya_pedida = p.vehiculo_id in con_reciente
        con_reciente.add(p.vehiculo_id)
        if ya_pedida and p.estado in ("vencida", "descartada"):
            continue
        base = {"ruta": f"/area/seguimiento?folio={p.folio}", "texto": f"{p.folio} · {_nombre_vehiculo(p.vehiculo)}"}
        if p.estado == "pendiente":
            plazo = vigencia.plazo(p)
            if plazo and plazo["estado"] == "por_vencer":
                vence = (vigencia.limites(p)[1] - timedelta(hours=6)).strftime("%d/%m/%Y")
                items.append({**base, "id": f"area-vence-{p.id}", "tipo": "por_vencer",
                              "titulo": f"Lleva la unidad antes del {vence} o se cancelará",
                              "fecha": plazo["aviso_at"]})
        elif p.estado == "vencida":
            if p.atendida_at and p.atendida_at >= reciente:
                items.append({**base, "id": f"area-venc-{p.id}", "tipo": "vencida",
                              "titulo": "Tu solicitud se canceló: la unidad no llegó a tiempo",
                              "fecha": _iso_o_none(p.atendida_at)})
        elif p.estado == "descartada":
            if p.atendida_at and p.atendida_at >= reciente:
                items.append({**base, "id": f"area-desc-{p.id}", "tipo": "descartada",
                              "titulo": "Tu solicitud no procedió", "fecha": _iso_o_none(p.atendida_at)})
        elif s and s.estado == "entregada":
            if s.fecha_entrega and s.fecha_entrega >= reciente:
                items.append({**base, "id": f"area-ent-{p.id}", "tipo": "entregada",
                              "titulo": "Tu vehículo fue entregado", "fecha": _iso_o_none(s.fecha_entrega)})
        elif s and servicio_listo(s):
            items.append({**base, "id": f"area-listo-{p.id}", "tipo": "listo",
                          "titulo": "Tu vehículo está listo para entregarse", "fecha": _iso_o_none(s.updated_at)})
        elif s:
            items.append({**base, "id": f"area-taller-{p.id}", "tipo": "en_taller",
                          "titulo": "Tu vehículo está en el taller", "estado": s.estado,
                          "fecha": _iso_o_none(s.updated_at)})
    # Primero lo que requiere que el área haga algo (recoger la unidad)
    orden = {"por_vencer": 0, "listo": 1, "en_taller": 2, "vencida": 3, "entregada": 4, "descartada": 5}
    items.sort(key=lambda n: orden[n["tipo"]])
    return items


def _iso_o_none(dt):
    return dt.isoformat() if dt else None


# ─── Notificaciones (pendientes según el rol) ───
@general_bp.route("/notificaciones", methods=["GET"])
@role_required(*ROLES)
def notificaciones():
    user = get_current_user()
    items = []

    if user.role == "area":
        items = _notificaciones_area(user)
    elif user.role == "admin":
        # Órdenes de compra que mandó parque vehicular y falta atender
        pendientes = (
            OrdenCompra.query.filter(OrdenCompra.estado == "enviada")
            .options(*orden_compra_en_lista())
            .order_by(OrdenCompra.created_at.asc())
            .all()
        )
        for o in pendientes:
            items.append({
                "id": f"orden-{o.id}",
                "tipo": "orden_compra",
                "titulo": "Orden de compra por atender",
                "texto": f"{o.folio} · {_nombre_vehiculo(o.solicitud.vehiculo)}",
                "solicitud_id": o.solicitud_id,
                "ruta": "/admin/ordenes-compra",
                "fecha": o.created_at.isoformat() if o.created_at else None,
            })
    elif user.role == "mecanico":  # el superusuario no opera: sin avisos
        # Coordinación: solicitudes que acaban de llegar (las más recientes primero)
        nuevas = (
            PeticionServicio.query
            .filter(PeticionServicio.estado == "pendiente",
                    PeticionServicio.recibida_at.is_(None),
                    PeticionServicio.created_at >= utcnow() - timedelta(hours=HORAS_NUEVA))
            .options(*peticion_en_lista())
            .order_by(PeticionServicio.created_at.desc(), PeticionServicio.id.desc())
            .all()
        )
        for p in nuevas:
            falla = " ".join((p.descripcion_falla or "").split())
            items.append({
                "id": f"nueva-{p.id}",
                "tipo": "nueva_solicitud",
                "titulo": f"Nueva solicitud de {p.vehiculo.area or 'un área'}",
                "texto": f"{p.folio} · {_nombre_vehiculo(p.vehiculo)}" + (f" · {falla[:60]}{'…' if len(falla) > 60 else ''}" if falla else ""),
                "ruta": "/mecanico/solicitudes-areas?orden=recientes",
                "fecha": _iso_o_none(p.created_at),
            })
        # Solicitudes por vencer (el área no ha traído la unidad)
        for p in por_vencer():
            vence = (vigencia.limites(p)[1] - timedelta(hours=6)).strftime("%d/%m/%Y")
            items.append({
                "id": f"por-vencer-{p.id}",
                "tipo": "por_vencer",
                "titulo": f"Se cancela el {vence}: el área no ha traído la unidad",
                "texto": f"{p.folio} · {_nombre_vehiculo(p.vehiculo)} · {p.vehiculo.area or '—'}",
                "ruta": "/mecanico/solicitudes-areas",
                "fecha": _iso_o_none(p.created_at),
            })
        # Servicios del mecánico que siguen en el taller
        activos = (
            Solicitud.query.filter(
                Solicitud.mecanico_id == user.id,
                Solicitud.estado.in_(EN_TALLER),
            )
            .options(joinedload(Solicitud.vehiculo))
            .order_by(Solicitud.updated_at.desc())
            .all()
        )
        # ¿El admin se la asignó a este mecánico? (no la registró él). Una sola
        # consulta para todos sus servicios en lugar de una por servicio.
        ajenos = [s.id for s in activos if s.creado_por_id != user.id]
        asignadas = {
            sid for (sid,) in db.session.query(SolicitudEvento.solicitud_id).filter(
                SolicitudEvento.solicitud_id.in_(ajenos),
                SolicitudEvento.accion.like("Asignó a%"),
            ).distinct()
        } if ajenos else set()
        for s in activos:
            reasignada = s.id in asignadas
            items.append({
                "id": f"taller-{s.id}",
                "tipo": "reasignada" if reasignada else "en_taller",
                "titulo": "Te asignaron este servicio" if reasignada else "Servicio en proceso",
                "texto": f"{s.folio} · {_nombre_vehiculo(s.vehiculo)}",
                "solicitud_id": s.id,
                "estado": s.estado,
                "fecha": s.updated_at.isoformat() if s.updated_at else None,
            })

    return jsonify({"total": len(items), "items": items}), 200
