# backend/colores.py
# Colores del sistema que elige el superusuario (Configuración del sistema ›
# Colores). Sin registro en colores_sistema se usan los originales (los mismos
# de frontend/src/config/colors.js). Se exige contraste legible (WCAG AA):
# texto blanco sobre el color principal y su tono oscuro ≥ 4.5:1, y un fondo
# claro, porque los textos del sistema son oscuros.
import json
import re

PREDETERMINADO = {
    "principal": "#9F2241",
    "principal_oscuro": "#7D1A33",
    "principal_claro": "#B83A58",
    "fondo": "#F5F7FA",
}

HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")


def _luminancia(hexa):
    def canal(c):
        c = c / 255
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (int(hexa[i:i + 2], 16) for i in (1, 3, 5))
    return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b)


def contraste(a, b):
    la, lb = sorted((_luminancia(a), _luminancia(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def validar(datos):
    """Devuelve (datos_limpios, error)."""
    if not isinstance(datos, dict):
        return None, "Los colores no son válidos"
    limpio = {}
    for campo in PREDETERMINADO:
        v = datos.get(campo)
        if not isinstance(v, str) or not HEX.match(v):
            return None, "Cada color debe escribirse como #RRGGBB"
        limpio[campo] = v.upper()
    if contraste(limpio["principal"], "#FFFFFF") < 4.5:
        return None, "El color principal es muy claro: el texto blanco de los botones no se leería. Elige uno más oscuro."
    if contraste(limpio["principal_oscuro"], "#FFFFFF") < 4.5:
        return None, "El tono oscuro es muy claro: el texto blanco no se leería. Elige uno más oscuro."
    if _luminancia(limpio["fondo"]) < 0.75:
        return None, "El fondo es muy oscuro: los textos del sistema no se leerían. Elige uno más claro."
    return limpio, None


def colores_vigentes():
    from extensions import db
    from models import ColoresSistema

    try:
        r = db.session.get(ColoresSistema, 1)
        if r:
            datos, error = validar(json.loads(r.datos))
            if not error:
                return datos
    except Exception:  # tabla aún no creada o dato dañado: los originales
        pass
    return dict(PREDETERMINADO)
