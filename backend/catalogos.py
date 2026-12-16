# backend/catalogos.py
# Catálogos y listas que el superusuario edita (Configuración del sistema ›
# Catálogos). Sin registro en catalogos_sistema se usan los de aquí.
# Los mismos valores están en frontend/src/config/catalogos.js.
#   checklist:          accesorios y herramientas del formato de ingreso. Se pueden
#                       renombrar, agregar y desactivar; nunca se borran (los
#                       servicios anteriores conservan lo que se marcó).
#   talleres_foraneos:  nombre de cada taller (las claves son fijas: columnas de la BD)
#   tipos_servicio, prioridades: solo el nombre que se muestra
import json
import re

CHECKLIST = [
    ("espejo_derecho", "Espejo lateral derecho"),
    ("espejo_izquierdo", "Espejo lateral izquierdo"),
    ("espejo_interior", "Espejo retrovisor"),
    ("limpiadores", "Limpiadores"),
    ("claxon", "Claxon"),
    ("viseras", "Viseras"),
    ("palanca_velocidades", "Palanca de velocidades"),
    ("cinturones", "Cinturones de seguridad"),
    ("antena", "Antena"),
    ("radio", "Radio"),
    ("clima", "Clima"),
    ("manijas", "Manijas"),
    ("parabrisas", "Parabrisas"),
    ("medallon_trasero", "Medallón trasero"),
    ("cristales_puerta", "Cristales de puerta"),
    ("encendedor", "Encendedor"),
    ("faros", "Faros y luces"),
    ("molduras", "Molduras"),
    ("calaveras", "Calaveras"),
    ("defensa_delantera", "Defensa delantera"),
    ("defensa_trasera", "Defensa trasera"),
    ("parrilla", "Parrilla"),
    ("llanta_refaccion", "Llantas de refacción"),
    ("tapones_ruedas", "Tapones de ruedas"),
    ("tapon_gasolina", "Tapón de gasolina"),
    ("tapon_radiador", "Tapón de radiador"),
    ("tapon_aceite", "Tapón de aceite"),
    ("bayoneta_aceite", "Bayoneta de aceite"),
    ("llave_cruz", "Llave cruz"),
    ("gato", "Gato"),
    ("senalamiento", "Señalamiento"),
    ("extintor", "Extinguidor"),
    ("cables_corriente", "Cable para corriente"),
    ("caja_herramientas", "Caja de herramientas"),
    ("porta_llantas", "Porta llantas"),
    ("baston_seguridad", "Bastón de seguridad"),
    ("placa_delantera", "Placa delantera"),
    ("placa_trasera", "Placa trasera"),
    ("llantas", "Llantas"),
    ("birlos", "Birlos"),
]

# Total de birlos: lleva un dato aparte en el formato; no se puede desactivar
CHECKLIST_FIJOS = {"birlos"}
CHECKLIST_MAX = 100

PREDETERMINADOS = {
    "checklist": [{"key": k, "label": l, "activo": True} for k, l in CHECKLIST],
    "talleres_foraneos": {"muelles": "Muelles", "llantas": "Llantas", "transmision": "Transmisión"},
    "tipos_servicio": {"correctivo": "Correctivo", "preventivo": "Preventivo", "emergencia": "Emergencia"},
    "prioridades": {"alta": "Alta", "media": "Media", "baja": "Baja"},
}

CLAVE_VALIDA = re.compile(r"^[a-z0-9_]{1,60}$")


def _nombre(valor, largo):
    if not isinstance(valor, str):
        return None
    valor = " ".join(valor.split())
    return valor if 1 <= len(valor) <= largo else None


def validar(clave, datos):
    """Devuelve (datos_limpios, error)."""
    if clave == "checklist":
        if not isinstance(datos, list) or not datos:
            return None, "La lista de accesorios no es válida"
        if len(datos) > CHECKLIST_MAX:
            return None, f"Máximo {CHECKLIST_MAX} conceptos"
        limpios, vistos = [], set()
        for item in datos:
            if not isinstance(item, dict):
                return None, "La lista de accesorios no es válida"
            key = item.get("key")
            label = _nombre(item.get("label"), 60)
            if not isinstance(key, str) or not CLAVE_VALIDA.match(key) or key in vistos:
                return None, "Un concepto tiene una clave inválida o repetida"
            if not label:
                return None, "Cada concepto necesita un nombre (máximo 60 caracteres)"
            activo = item.get("activo", True)
            if not isinstance(activo, bool):
                return None, "Indica si cada concepto está activo"
            if key in CHECKLIST_FIJOS and not activo:
                return None, "El total de birlos no se puede desactivar"
            vistos.add(key)
            limpios.append({"key": key, "label": label, "activo": activo})
        faltan = [k for k, _ in CHECKLIST if k not in vistos]
        if faltan:
            return None, "Los conceptos originales no se pueden borrar; desactívalos"
        if not any(i["activo"] for i in limpios):
            return None, "Deja al menos un concepto activo"
        return limpios, None

    base = PREDETERMINADOS[clave]
    if not isinstance(datos, dict) or set(datos) != set(base):
        return None, "La lista no es válida"
    limpios = {}
    for k in base:
        nombre = _nombre(datos[k], 40)
        if not nombre:
            return None, "Cada opción necesita un nombre (máximo 40 caracteres)"
        limpios[k] = nombre
    return limpios, None


def catalogos_vigentes():
    """{clave: datos} con los cambios del superusuario aplicados."""
    from models import CatalogoSistema

    vigentes = json.loads(json.dumps(PREDETERMINADOS))
    try:
        for c in CatalogoSistema.query.all():
            if c.clave in vigentes:
                datos, error = validar(c.clave, json.loads(c.datos))
                if not error:
                    vigentes[c.clave] = datos
    except Exception:  # tabla aún no creada o dato dañado: predeterminados
        pass
    return vigentes
