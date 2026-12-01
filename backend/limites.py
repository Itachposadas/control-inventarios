# backend/limites.py
# Límites de seguridad compartidos por todos los procesos del servidor.
#
# Cada intento se guarda como un renglón en limite_eventos (clave + fecha). Para
# saber si se pasó un límite se cuentan los renglones de esa clave dentro de la
# ventana de tiempo. Así el límite es el mismo aunque gunicorn tenga varios
# procesos y no se reinicia cuando Render reinicia el servicio.
#
# La IP del cliente se toma de request.remote_addr, que ProxyFix (app.py) ya
# corrigió con la dirección que agrega el proxy de Render. NUNCA se lee
# X-Forwarded-For directo: su primer valor lo escribe el propio cliente.
import random
from datetime import timedelta

from flask import request

from extensions import db
from models import LimiteEvento, utcnow

# Los eventos se guardan un día; los más viejos se borran de vez en cuando
CONSERVAR = timedelta(days=1)


def ip_cliente():
    return (request.remote_addr or "?")[:64]


def _clave(clave):
    return clave[:191]


def registrar(clave):
    db.session.add(LimiteEvento(clave=_clave(clave)))
    # Limpieza ocasional (≈ 1 de cada 100 registros) para que la tabla no crezca
    if random.random() < 0.01:
        LimiteEvento.query.filter(LimiteEvento.creado < utcnow() - CONSERVAR).delete(synchronize_session=False)


def contar(clave, segundos):
    desde = utcnow() - timedelta(seconds=segundos)
    return LimiteEvento.query.filter(LimiteEvento.clave == _clave(clave), LimiteEvento.creado > desde).count()


def excedido(clave, maximo, segundos):
    """Registra un intento más y dice si ya se pasó de `maximo` en la ventana.
    Hace commit para que los demás procesos lo vean de inmediato."""
    registrar(clave)
    db.session.commit()
    return contar(clave, segundos) > maximo


def olvidar(*claves):
    """Borra los intentos de esas claves (ej. al iniciar sesión bien o al desbloquear)."""
    LimiteEvento.query.filter(LimiteEvento.clave.in_([_clave(c) for c in claves])).delete(synchronize_session=False)


def olvidar_prefijo(prefijo):
    # autoescape: un "_" o "%" del nombre de usuario no se toma como comodín
    LimiteEvento.query.filter(
        LimiteEvento.clave.startswith(_clave(prefijo), autoescape=True)
    ).delete(synchronize_session=False)
