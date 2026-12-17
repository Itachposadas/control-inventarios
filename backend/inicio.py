# backend/inicio.py
# Página de inicio pública y su barra de navegación: el superusuario muestra u
# oculta cada parte y edita sus textos (Configuración del sistema › Página de
# inicio). Sin registro en pagina_inicio se usa lo de aquí. El mismo original
# está en frontend/src/config/inicio.js.
# En los textos, {nombre_sistema}, {ayuntamiento}, {coordinacion}, {gobierno}...
# se cambian por los textos institucionales. Un texto vacío no se muestra (en
# los botones se usa el original).
import json

ICONOS = ("llave", "lista", "auto", "buscar", "herramienta", "documento", "telefono", "reloj",
          "palomita", "edificio", "personas", "camion", "escudo", "calendario", "info")
MAX_PASOS = 8

PREDETERMINADO = {
    "barra": {
        "mostrar": True,
        "nombre": True,
        "como_funciona": True,
        "aviso": True,
        "consultar_folio": True,
        "ingresar": True,
        "texto_ingresar": "Ingresar al sistema",
    },
    "portada": {
        "insignia": True,
        "texto_insignia": "{gobierno}",
        "titulo": "{nombre_sistema}",
        "subtitulo": "Solicitudes de servicio, seguimiento por folio y formatos del taller municipal en un solo lugar.",
        "nota": "Acceso exclusivo para el personal autorizado del {ayuntamiento}.",
        "boton_ingresar": True,
        "texto_ingresar": "Ingresar al sistema",
        "boton_consultar": True,
        "texto_consultar": "Consultar folio",
        "iconos": True,
        "marca_agua": True,
    },
    "como_funciona": {
        "mostrar": True,
        "titulo": "Del área al taller en cuatro pasos",
        "subtitulo": "Todo el proceso queda registrado, sin formatos en papel.",
        "iconos": True,
        "numeros": True,
        "pasos": [
            {"icono": "llave", "titulo": "Ingreso con la cuenta del área",
             "texto": "Cada área cuenta con un usuario propio, asignado por la {coordinacion}."},
            {"icono": "lista", "titulo": "Solicitud del servicio",
             "texto": "Se elige el vehículo y se describe la falla que presenta, con el nombre de quien solicita."},
            {"icono": "auto", "titulo": "Entrega de la unidad en el taller",
             "texto": "El taller recibe la unidad y registra el diagnóstico y su ingreso."},
            {"icono": "buscar", "titulo": "Seguimiento con el folio",
             "texto": "Con el folio de la solicitud se consulta en qué etapa va el servicio hasta su entrega."},
        ],
        "nota": True,
        "texto_nota": "¿Su área aún no cuenta con usuario? Solicítelo en la {coordinacion}.",
        "icono_nota": True,
    },
    "pie": {
        "logos": True,
        "aviso": True,
        "derechos": True,
    },
}

# Largo máximo de cada texto
LARGOS = {
    "texto_ingresar": 40, "texto_insignia": 120, "titulo": 150, "subtitulo": 400, "nota": 300,
    "texto_consultar": 40, "texto_nota": 300,
}


def _texto(valor, largo):
    if not isinstance(valor, str):
        return None
    valor = " ".join(valor.split())
    return valor if len(valor) <= largo else None


def validar(datos):
    """Devuelve (datos_limpios, error). Exige la misma forma que PREDETERMINADO."""
    if not isinstance(datos, dict):
        return None, "La configuración no es válida"
    limpio = {}
    for parte, base in PREDETERMINADO.items():
        recibido = datos.get(parte)
        if not isinstance(recibido, dict):
            return None, f"Falta la parte «{parte}»"
        limpio[parte] = {}
        for campo, original in base.items():
            valor = recibido.get(campo)
            if isinstance(original, bool):
                if not isinstance(valor, bool):
                    return None, f"Valor no válido en {parte}.{campo}"
                limpio[parte][campo] = valor
            elif isinstance(original, str):
                largo = LARGOS.get(campo, 150)
                v = _texto(valor, largo)
                if v is None:
                    return None, f"Un texto pasa de {largo} caracteres o no es válido ({parte}.{campo})"
                limpio[parte][campo] = v
            elif campo == "pasos":
                if not isinstance(valor, list) or not valor or len(valor) > MAX_PASOS:
                    return None, f"Pon entre 1 y {MAX_PASOS} pasos"
                pasos = []
                for i, p in enumerate(valor, start=1):
                    if not isinstance(p, dict) or p.get("icono") not in ICONOS:
                        return None, f"El paso {i} no es válido"
                    titulo = _texto(p.get("titulo"), 100)
                    texto = _texto(p.get("texto"), 300)
                    if not titulo:
                        return None, f"El paso {i} necesita un título (máximo 100 caracteres)"
                    if texto is None:
                        return None, f"El texto del paso {i} pasa de 300 caracteres"
                    pasos.append({"icono": p["icono"], "titulo": titulo, "texto": texto})
                limpio[parte][campo] = pasos
    return limpio, None


def inicio_vigente():
    from extensions import db
    from models import PaginaInicio

    try:
        r = db.session.get(PaginaInicio, 1)
        if r:
            datos, error = validar(json.loads(r.datos))
            if not error:
                return datos
    except Exception:  # tabla aún no creada o dato dañado: el original
        pass
    return json.loads(json.dumps(PREDETERMINADO))
