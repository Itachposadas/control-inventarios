# backend/textos.py
# Textos institucionales que el superusuario puede cambiar sin programador
# (nombre de la coordinación, del ayuntamiento, administración, datos de
# contacto, pie de página del inicio...). Mientras una clave no tenga registro
# en la tabla textos_sistema se usa el valor de aquí.
# Los mismos valores están en frontend/src/config/textos.js: si cambias uno
# aquí, cámbialo también allá.

PREDETERMINADOS = {
    "nombre_sistema": "Sistema de Control de Parque Vehicular",
    "coordinacion": "Coordinación de Parque Vehicular",
    "ayuntamiento": "H. Ayuntamiento de Atlacomulco",
    "gobierno": "Gobierno Municipal de Atlacomulco",
    "municipio": "Municipio de Atlacomulco",
    "municipio_corto": "Atlacomulco",
    "administracion": "Administración 2025–2027",
    "lugar": "Atlacomulco de Fabela, Méx.",
    "direccion": "Palacio Municipal S/n, Col. Centro",
    "localidad": "Atlacomulco de Fabela, Estado de México",
    "codigo_postal": "50450",
    "telefono": "(712)1220333, 7122020200",
    "pie_texto": "",
}

# Claves que pueden quedar vacías (las demás, vacías, vuelven a su valor original)
OPCIONALES = {"pie_texto"}

LARGO_MAXIMO = {"pie_texto": 300, "codigo_postal": 10}
LARGO_DEFAULT = 150


def textos_vigentes():
    """{clave: valor} con los cambios del superusuario aplicados."""
    from models import TextoSistema

    valores = dict(PREDETERMINADOS)
    try:
        for t in TextoSistema.query.all():
            if t.clave in valores:
                valores[t.clave] = t.valor
    except Exception:  # tabla aún no creada: se usan los originales
        pass
    return valores


def texto(clave):
    return textos_vigentes().get(clave, PREDETERMINADOS.get(clave, ""))
