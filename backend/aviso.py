# backend/aviso.py
# Aviso de privacidad (página pública /aviso-privacidad). El superusuario edita el
# texto y su presentación en Configuración del sistema › Aviso de privacidad. Sin
# registro en aviso_privacidad se usa el de aquí.
#
# Texto de cada sección: párrafos separados por un renglón en blanco; los renglones
# que empiezan con "- " forman una lista. {ayuntamiento}, {coordinacion} y
# {nombre_sistema} se cambian por los textos institucionales; lo que va entre
# corchetes [ ] se resalta como dato pendiente.
import json

FUENTES = ("inter", "arial", "verdana", "tahoma", "trebuchet", "georgia", "times")
TAMANOS_TEXTO = (14, 15, 16, 17, 18, 20)
TAMANOS_TITULO = (16, 18, 20, 22, 24)
ALINEACIONES = ("izquierda", "justificado")
MAX_SECCIONES = 30

PREDETERMINADO = {
    "titulo": "Aviso de privacidad integral",
    "actualizacion": "22 de octubre de 2026",
    "borrador": True,
    "estilo": {"fuente": "inter", "tamano": 15, "tamano_titulos": 18, "alineacion": "izquierda"},
    "secciones": [
        {"titulo": "1. Responsable del tratamiento", "texto":
            "El {ayuntamiento}, Estado de México, por conducto de la {coordinacion}, con domicilio en "
            "[domicilio de la Coordinación], es el responsable del tratamiento de los datos personales "
            "que se recaban en el {nombre_sistema}."},
        {"titulo": "2. Datos personales que se recaban", "texto":
            "- Del personal con cuenta en el sistema: nombre de usuario y, en su caso, nombre completo y correo electrónico institucional.\n"
            "- Nombre de quien solicita el servicio en nombre de su área.\n"
            "- Nombre del operador de la unidad al momento de su entrega.\n"
            "- Nombre de la persona que recibe herramientas en préstamo.\n"
            "- Fotografías de las unidades como evidencia del servicio, en las que podrían aparecer personas de manera incidental.\n"
            "- Registro de actividad dentro del sistema (usuario, fecha y hora de cada acción).\n\n"
            "No se recaban datos personales sensibles."},
        {"titulo": "3. Finalidades del tratamiento", "texto":
            "Los datos personales se utilizan para:\n\n"
            "- Registrar, atender y dar seguimiento a las solicitudes de servicio de los vehículos municipales.\n"
            "- Acreditar la solicitud, recepción, autorización y entrega en los formatos del taller.\n"
            "- Integrar las órdenes de compra de refacciones y el control del préstamo de herramientas.\n"
            "- Identificar a las personas usuarias y proteger el acceso a sus cuentas.\n"
            "- Elaborar reportes e historiales del parque vehicular."},
        {"titulo": "4. Fundamento legal", "texto":
            "El tratamiento se realiza con fundamento en la legislación aplicable en materia de protección de "
            "datos personales en posesión de sujetos obligados, tanto general como del Estado de México y "
            "Municipios, así como en las atribuciones del Ayuntamiento previstas en la Ley Orgánica Municipal "
            "del Estado de México. [artículos específicos que indique la Unidad de Transparencia]"},
        {"titulo": "5. Transferencia de datos", "texto":
            "Los datos personales no se transfieren a terceros, salvo las transferencias necesarias para atender "
            "requerimientos de información de una autoridad competente que estén debidamente fundados y motivados."},
        {"titulo": "6. Conservación", "texto":
            "Los datos se conservan durante el tiempo necesario para cumplir las finalidades descritas y "
            "conforme a los plazos de conservación del archivo municipal."},
        {"titulo": "7. Derechos ARCO", "texto":
            "Usted puede ejercer sus derechos de acceso, rectificación, cancelación y oposición (ARCO), así como "
            "la portabilidad de sus datos, ante la Unidad de Transparencia del {ayuntamiento}, ubicada en "
            "[domicilio de la Unidad de Transparencia], teléfono [teléfono], correo [correo electrónico], o por "
            "medio de la Plataforma Nacional de Transparencia."},
        {"titulo": "8. Cambios al aviso de privacidad", "texto":
            "Cualquier cambio a este aviso de privacidad se publicará en esta misma página, indicando la fecha "
            "de la última actualización."},
    ],
}


def _una_linea(valor, largo):
    if not isinstance(valor, str):
        return None
    valor = " ".join(valor.split())
    return valor if 1 <= len(valor) <= largo else None


def _bloque(valor, largo):
    """Texto de varios renglones: quita espacios sobrantes y deja a lo más un renglón en blanco seguido."""
    if not isinstance(valor, str):
        return None
    renglones = [" ".join(r.split()) for r in valor.replace("\r", "").split("\n")]
    limpio, vacio = [], False
    for r in renglones:
        if not r:
            if not vacio and limpio:
                limpio.append("")
            vacio = True
            continue
        limpio.append(r)
        vacio = False
    texto = "\n".join(limpio).strip()
    return texto if 1 <= len(texto) <= largo else None


def validar(datos):
    """Devuelve (datos_limpios, error)."""
    if not isinstance(datos, dict):
        return None, "El aviso no es válido"
    titulo = _una_linea(datos.get("titulo"), 120)
    if not titulo:
        return None, "Escribe el título del aviso (máximo 120 caracteres)"
    actualizacion = _una_linea(datos.get("actualizacion"), 60)
    if not actualizacion:
        return None, "Escribe la fecha de última actualización (máximo 60 caracteres)"
    borrador = datos.get("borrador")
    if not isinstance(borrador, bool):
        return None, "Indica si se muestra el aviso de borrador"

    e = datos.get("estilo") or {}
    if not isinstance(e, dict):
        return None, "El estilo no es válido"
    estilo = {
        "fuente": e.get("fuente"),
        "tamano": e.get("tamano"),
        "tamano_titulos": e.get("tamano_titulos"),
        "alineacion": e.get("alineacion"),
    }
    if estilo["fuente"] not in FUENTES:
        return None, "Tipo de letra no válido"
    if estilo["tamano"] not in TAMANOS_TEXTO or isinstance(estilo["tamano"], bool):
        return None, "Tamaño de texto no válido"
    if estilo["tamano_titulos"] not in TAMANOS_TITULO or isinstance(estilo["tamano_titulos"], bool):
        return None, "Tamaño de títulos no válido"
    if estilo["alineacion"] not in ALINEACIONES:
        return None, "Alineación no válida"

    secciones = datos.get("secciones")
    if not isinstance(secciones, list) or not secciones:
        return None, "El aviso necesita al menos una sección"
    if len(secciones) > MAX_SECCIONES:
        return None, f"Máximo {MAX_SECCIONES} secciones"
    limpias = []
    for i, s in enumerate(secciones, start=1):
        if not isinstance(s, dict):
            return None, "Las secciones no son válidas"
        st = _una_linea(s.get("titulo"), 150)
        tx = _bloque(s.get("texto"), 5000)
        if not st:
            return None, f"La sección {i} necesita un título (máximo 150 caracteres)"
        if not tx:
            return None, f"La sección {i} necesita texto (máximo 5000 caracteres)"
        limpias.append({"titulo": st, "texto": tx})

    return {"titulo": titulo, "actualizacion": actualizacion, "borrador": borrador,
            "estilo": estilo, "secciones": limpias}, None


def aviso_vigente():
    from models import AvisoPrivacidad

    try:
        from extensions import db
        r = db.session.get(AvisoPrivacidad, 1)
        if r:
            datos, error = validar(json.loads(r.datos))
            if not error:
                return datos
    except Exception:  # tabla aún no creada o dato dañado: el original
        pass
    return json.loads(json.dumps(PREDETERMINADO))
