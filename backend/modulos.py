# backend/modulos.py
# Módulos que el superusuario puede apagar (Configuración del sistema › Módulos).
# Un módulo apagado desaparece de los menús y ya no se puede registrar nada en él;
# lo ya capturado sigue visible en el expediente de cada unidad. Sin registro en
# la tabla modulos_sistema, el módulo está encendido.
# Las claves y nombres están también en frontend/src/config/modulos.js.

MODULOS = {
    "almacen": "Almacén",
    "herramientas": "Préstamo de herramientas",
    "foraneo": "Taller foráneo",
    "evidencia": "Evidencia fotográfica",
    "consulta_folio": "Consulta pública de folio",
}

# Blueprint → (módulo, solo_escritura). Con solo_escritura las consultas (GET)
# siguen permitidas para mostrar lo ya registrado.
BLUEPRINTS = {
    "almacen": ("almacen", False),
    "herramientas": ("herramientas", False),
    "foraneas": ("foraneo", True),
    "fotos": ("evidencia", True),
    "publico": ("consulta_folio", False),
}


def modulos_activos():
    """{clave: True/False} de todos los módulos."""
    from models import ModuloSistema

    estado = {clave: True for clave in MODULOS}
    try:
        for m in ModuloSistema.query.all():
            if m.clave in estado:
                estado[m.clave] = bool(m.activo)
    except Exception:  # tabla aún no creada: todos encendidos
        pass
    return estado


def modulo_activo(clave):
    return modulos_activos().get(clave, True)


def bloqueo_de_modulo(blueprint, metodo):
    """Mensaje si la petición toca un módulo apagado; None si se permite."""
    regla = BLUEPRINTS.get(blueprint)
    if not regla:
        return None
    clave, solo_escritura = regla
    if solo_escritura and metodo in ("GET", "HEAD", "OPTIONS"):
        return None
    if modulo_activo(clave):
        return None
    return f"El módulo «{MODULOS[clave]}» está desactivado"
