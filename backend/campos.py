# backend/campos.py
# Campos de formularios que el superusuario configura (Configuración del sistema ›
# Campos de formularios): obligatorio, opcional u oculto. Los campos que el
# sistema necesita (no de inventario, área, falla...) no aparecen aquí: siempre
# son obligatorios. Sin registro en campos_formulario se usa el predeterminado.
# Las mismas claves están en frontend/src/config/campos.js.

MODOS = ("obligatorio", "opcional", "oculto")

FORMULARIOS = {
    # Alta y edición de vehículos (administración)
    "vehiculo": {
        "numero_economico": ("No. económico", "opcional"),
        "placas": ("Placas", "opcional"),
        "unidad": ("Tipo de unidad", "opcional"),
        "marca": ("Marca", "opcional"),
        "modelo": ("Año (modelo)", "opcional"),
        "color": ("Color", "opcional"),
        "descripcion": ("Descripción", "opcional"),
        "serie": ("No. de serie", "opcional"),
        "no_motor": ("No. de motor", "opcional"),
        "np": ("No. progresivo", "opcional"),
    },
    # Solicitud de servicio que envía un área
    "solicitud": {
        "solicitante_nombre": ("Nombre completo de quien solicita", "obligatorio"),
    },
}


def modos_vigentes():
    """{formulario: {campo: modo}} con los cambios del superusuario aplicados."""
    from models import CampoFormulario

    modos = {f: {c: d[1] for c, d in campos.items()} for f, campos in FORMULARIOS.items()}
    try:
        for r in CampoFormulario.query.all():
            if r.campo in modos.get(r.formulario, {}) and r.modo in MODOS:
                modos[r.formulario][r.campo] = r.modo
    except Exception:  # tabla aún no creada: predeterminados
        pass
    return modos


def modos_de(formulario):
    return modos_vigentes()[formulario]
