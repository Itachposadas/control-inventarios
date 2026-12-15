# backend/routes/reportes.py
# Reportes del admin. Se toman los servicios cuyo INGRESO a taller cae en el periodo.
from collections import defaultdict
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify, send_file
from sqlalchemy import func
from sqlalchemy.orm import contains_eager
from extensions import db
from models import Solicitud, SolicitudEvento, Vehiculo, PeticionServicio, utcnow
from auth_utils import role_required
from routes.solicitudes import EN_TALLER

reportes_bp = Blueprint("reportes", __name__, url_prefix="/api/reportes")

TERMINADOS = ("entregada",)
TOP = 10

# Las fechas se guardan en UTC; los periodos se cuentan en hora del centro de México
# (UTC-6, sin horario de verano desde 2022). Así un servicio de las 7 pm del día 30
# no cae en el mes siguiente.
UTC_OFFSET = timedelta(hours=6)


def _local(dt_utc):
    return dt_utc - UTC_OFFSET


def _utc_desde_local(d):
    return datetime.combine(d, datetime.min.time()) + UTC_OFFSET


def _fecha(valor, por_defecto):
    try:
        return datetime.strptime(valor, "%Y-%m-%d").date()
    except (TypeError, ValueError):
        return por_defecto


def _meses(desde, hasta):
    """Lista 'AAAA-MM' de cada mes entre dos fechas (incluidos)."""
    meses, y, m = [], desde.year, desde.month
    while (y, m) <= (hasta.year, hasta.month):
        meses.append(f"{y}-{m:02d}")
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return meses


def _nombre(v):
    return v.numero_economico or v.unidad or v.no_inventario


def _completadas_por_bitacora(servicios):
    """Servicios terminados sin fecha de entrega (registros de antes de que existiera):
    su fecha de término es el paso "Completada" de la bitácora. Una sola consulta."""
    ids = [s.id for s in servicios if s.estado in TERMINADOS and not s.fecha_entrega]
    if not ids:
        return {}
    return dict(
        db.session.query(SolicitudEvento.solicitud_id, func.max(SolicitudEvento.created_at))
        .filter(SolicitudEvento.solicitud_id.in_(ids), SolicitudEvento.accion == "Avanzó a Completada")
        .group_by(SolicitudEvento.solicitud_id)
        .all()
    )


def _periodo():
    """(desde, hasta, area) de ?desde=AAAA-MM-DD&hasta=...&area=; por defecto, el mes en curso."""
    hoy = _local(utcnow()).date()
    desde = _fecha(request.args.get("desde"), hoy.replace(day=1))
    hasta = _fecha(request.args.get("hasta"), hoy)
    return desde, hasta, (request.args.get("area") or "").strip()


@reportes_bp.route("", methods=["GET"])
@reportes_bp.route("/", methods=["GET"])
@role_required("admin")
def reporte():
    desde, hasta, area = _periodo()
    if desde > hasta:
        return jsonify({"msg": "La fecha inicial no puede ser mayor a la final"}), 400
    return jsonify(calcular_reporte(desde, hasta, area)), 200


@reportes_bp.route("/excel", methods=["GET"])
@role_required("admin")
def reporte_excel():
    """El mismo reporte en un archivo de Excel (.xlsx)."""
    from reporte_excel import generar_excel  # openpyxl solo se carga si se pide el Excel

    desde, hasta, area = _periodo()
    if desde > hasta:
        return jsonify({"msg": "La fecha inicial no puede ser mayor a la final"}), 400
    archivo = generar_excel(calcular_reporte(desde, hasta, area))
    nombre = f"reporte-mantenimiento_{desde}_{hasta}{'_' + area.replace(' ', '-') if area else ''}.xlsx"
    return send_file(
        archivo, as_attachment=True, download_name=nombre,
        mimetype="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


def solicitudes_por_area(desde, hasta, area=""):
    """Solicitudes que enviaron las áreas en el periodo y qué pasó con ellas.
    cumplimiento = de las que ya se resolvieron por el área (atendidas o vencidas),
    qué porcentaje sí llevó la unidad. Las más vencidas van primero (rezago)."""
    query = (
        PeticionServicio.query.join(Vehiculo, PeticionServicio.vehiculo_id == Vehiculo.id)
        .with_entities(Vehiculo.area, PeticionServicio.estado)
        .filter(
            PeticionServicio.created_at >= _utc_desde_local(desde),
            PeticionServicio.created_at < _utc_desde_local(hasta + timedelta(days=1)),
        )
    )
    if area:
        query = query.filter(Vehiculo.area == area)
    filas = defaultdict(lambda: {"enviadas": 0, "atendida": 0, "vencida": 0, "descartada": 0, "pendiente": 0})
    for area_v, estado in query.all():
        f = filas[area_v or "Sin área"]
        f["enviadas"] += 1
        f[estado] = f.get(estado, 0) + 1
    resultado = []
    for nombre, f in filas.items():
        resueltas = f["atendida"] + f["vencida"]
        resultado.append({
            "area": nombre,
            "enviadas": f["enviadas"],
            "atendidas": f["atendida"],
            "vencidas": f["vencida"],
            "descartadas": f["descartada"],
            "pendientes": f["pendiente"],
            "cumplimiento": round(f["atendida"] / resueltas, 4) if resueltas else None,
        })
    return sorted(resultado, key=lambda x: (-x["vencidas"], -x["enviadas"], x["area"]))


def calcular_reporte(desde, hasta, area=""):
    """Resumen, gasto por mes/área/tipo y vehículos con más gasto e ingresos del periodo."""
    query = (
        Solicitud.query.join(Vehiculo)
        .options(contains_eager(Solicitud.vehiculo))
        .filter(
            Solicitud.fecha_ingreso >= _utc_desde_local(desde),
            Solicitud.fecha_ingreso < _utc_desde_local(hasta + timedelta(days=1)),
        )
    )
    if area:
        query = query.filter(Vehiculo.area == area)
    servicios = query.order_by(Solicitud.fecha_ingreso.asc()).all()
    completadas_bitacora = _completadas_por_bitacora(servicios)

    # ─── Acumuladores ───
    por_mes = {m: {"mes": m, "gasto": 0.0, "servicios": 0, "terminados": 0} for m in _meses(desde, hasta)}
    por_area = defaultdict(lambda: {"gasto": 0.0, "servicios": 0})
    por_tipo = defaultdict(lambda: {"gasto": 0.0, "servicios": 0})
    por_vehiculo = {}
    dias_taller = []
    gasto_total = 0.0
    terminados = en_taller = sin_costo = con_costo = 0

    for s in servicios:
        v = s.vehiculo
        costo = float(s.costo) if s.costo is not None else 0.0
        mes = _local(s.fecha_ingreso).strftime("%Y-%m")
        terminado = s.estado in TERMINADOS

        gasto_total += costo
        terminados += terminado
        en_taller += s.estado in EN_TALLER
        sin_costo += terminado and s.costo is None
        con_costo += s.costo is not None

        if mes in por_mes:
            por_mes[mes]["gasto"] += costo
            por_mes[mes]["servicios"] += 1
            por_mes[mes]["terminados"] += terminado

        a = por_area[v.area or "Sin área"]
        a["gasto"] += costo
        a["servicios"] += 1

        t = por_tipo[s.tipo]
        t["gasto"] += costo
        t["servicios"] += 1

        pv = por_vehiculo.setdefault(v.id, {
            "vehiculo_id": v.id,
            "nombre": _nombre(v),
            "no_inventario": v.no_inventario,
            "area": v.area,
            "gasto": 0.0,
            "servicios": 0,
        })
        pv["gasto"] += costo
        pv["servicios"] += 1

        completada = (s.fecha_entrega or completadas_bitacora.get(s.id)) if terminado else None
        if completada:
            dias_taller.append((completada - s.fecha_ingreso).total_seconds() / 86400)

    def ordenar(dic, clave):
        return sorted(
            [{clave: k, **val} for k, val in dic.items()],
            key=lambda x: (-x["gasto"], -x["servicios"]),
        )

    vehiculos = list(por_vehiculo.values())
    solicitudes = solicitudes_por_area(desde, hasta, area)

    return {
        "periodo": {"desde": desde.isoformat(), "hasta": hasta.isoformat(), "area": area or None},
        "resumen": {
            "servicios": len(servicios),
            "terminados": terminados,
            "en_taller": en_taller,
            "gasto_total": round(gasto_total, 2),
            # Promedio solo de los servicios que ya tienen costo capturado
            "gasto_promedio": round(gasto_total / con_costo, 2) if con_costo else 0,
            "sin_costo": sin_costo,
            "dias_promedio_taller": round(sum(dias_taller) / len(dias_taller), 1) if dias_taller else None,
            "solicitudes_enviadas": sum(x["enviadas"] for x in solicitudes),
            "solicitudes_vencidas": sum(x["vencidas"] for x in solicitudes),
        },
        "por_mes": list(por_mes.values()),
        "por_area": ordenar(por_area, "area"),
        "por_tipo": ordenar(por_tipo, "tipo"),
        "top_costo": sorted(vehiculos, key=lambda x: (-x["gasto"], -x["servicios"]))[:TOP],
        "top_ingresos": sorted(vehiculos, key=lambda x: (-x["servicios"], -x["gasto"]))[:TOP],
        # Rezago: solicitudes vencidas porque el área no llevó la unidad
        "solicitudes_por_area": solicitudes,
    }
