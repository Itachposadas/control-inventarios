# backend/consultas.py
# Opciones de carga para las listas. Sin ellas, al convertir cada renglón a JSON
# SQLAlchemy hace una consulta por cada relación de cada renglón (vehículo,
# fotos, orden de compra, refacciones…): con 500 servicios eran más de 1,000
# consultas por pantalla. Con estas opciones cada relación se trae junta, en
# una consulta para toda la lista, y la respuesta es exactamente la misma.
#
# Uso: query.options(*servicio_en_lista())
#   con_vehiculo_unido=True cuando la consulta ya hace .join(Vehiculo):
#   aprovecha ese mismo JOIN en lugar de agregar otro.
from sqlalchemy.orm import contains_eager, joinedload, load_only, selectinload

from models import OrdenCompra, PeticionServicio, Solicitud, SolicitudEvento, SolicitudFoto, Usuario


def _vehiculo(relacion, unido):
    return contains_eager(relacion) if unido else joinedload(relacion)


def servicio_en_lista(con_vehiculo_unido=False):
    """Lo que usa Solicitud.to_dict() sin detalle."""
    return (
        _vehiculo(Solicitud.vehiculo, con_vehiculo_unido),
        joinedload(Solicitud.mecanico).joinedload(Usuario.rol),
        # De las fotos solo se usa el tipo y de la orden de compra solo el folio
        selectinload(Solicitud.fotos).load_only(SolicitudFoto.solicitud_id, SolicitudFoto.tipo),
        selectinload(Solicitud.orden_compra).load_only(OrdenCompra.solicitud_id, OrdenCompra.folio),
    )


def peticion_en_lista(con_vehiculo_unido=False):
    """Lo que usan PeticionServicio.to_dict(), la vista del área y sus avisos."""
    return (
        _vehiculo(PeticionServicio.vehiculo, con_vehiculo_unido),
        selectinload(PeticionServicio.materiales),
        joinedload(PeticionServicio.creado_por),
        joinedload(PeticionServicio.atendida_por),
        # El servicio que se abrió y sus fotos (para saber si ya está listo)
        selectinload(PeticionServicio.solicitud)
        .selectinload(Solicitud.fotos).load_only(SolicitudFoto.solicitud_id, SolicitudFoto.tipo),
    )


def orden_compra_en_lista(con_solicitud_unida=False):
    """Lo que usa OrdenCompra.to_dict(): el servicio, su vehículo, su mecánico y sus piezas."""
    servicio = contains_eager(OrdenCompra.solicitud) if con_solicitud_unida else joinedload(OrdenCompra.solicitud)
    return (
        servicio.joinedload(Solicitud.vehiculo),
        servicio.joinedload(Solicitud.mecanico),
        servicio.selectinload(Solicitud.piezas),
        joinedload(OrdenCompra.atendida_por),
    )


def evento_en_lista():
    """Bitácora (actividad reciente): el servicio y quién lo hizo."""
    return (joinedload(SolicitudEvento.solicitud), joinedload(SolicitudEvento.usuario))
