# backend/migrar.py
# Corre las migraciones de la base de datos (crear tablas y columnas que falten,
# completar datos nuevos) con un usuario de BD que SÍ tiene permisos de
# estructura. Así la API puede trabajar con un usuario que solo lee y escribe
# datos (MIGRAR_AL_ARRANCAR=0). Solo agrega: nunca borra tablas, columnas ni registros.
#
# Uso (desde backend/):
#   python migrar.py
# Toma la conexión del .env. Si existen DB_MIGRACION_USER y DB_MIGRACION_PASSWORD,
# los usa en lugar de DB_USER y DB_PASSWORD (el usuario con permisos de estructura).
import os
import sys

from dotenv import load_dotenv

load_dotenv()
if os.getenv("DB_MIGRACION_USER"):
    os.environ["DB_USER"] = os.environ["DB_MIGRACION_USER"]
    os.environ["DB_PASSWORD"] = os.getenv("DB_MIGRACION_PASSWORD", "")
# La migración se hace aquí, no al crear la app
os.environ["MIGRAR_AL_ARRANCAR"] = "0"

from app import create_app, migrar  # noqa: E402  (después de ajustar el entorno)


def main():
    app = create_app()
    try:
        migrar(app)
    except Exception as e:  # el detalle va a la consola, sin datos de conexión
        print(f"✗ La migración falló: {type(e).__name__}: {e}", file=sys.stderr)
        return 1
    print("✓ Base de datos al día (solo se agregaron tablas, columnas o datos faltantes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
