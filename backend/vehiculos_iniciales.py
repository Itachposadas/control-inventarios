# backend/vehiculos_iniciales.py
# Catálogo de vehículos (con su área) para una instalación nueva.
#
#   python vehiculos_iniciales.py exportar vehiculos.csv   → guarda el catálogo de esta base
#   python vehiculos_iniciales.py cargar vehiculos.csv     → lo agrega a la base de este servidor
#
# Solo lleva los datos de cada unidad: no servicios, usuarios ni fotos. Las áreas
# salen de la columna "area" (en el sistema el área es el texto de cada vehículo).
# Cargar es seguro de repetir: los números de inventario que ya existen se saltan.
# El archivo es CSV en UTF-8 y se puede revisar o corregir en Excel antes de cargarlo.
import csv
import os
import sys

os.environ.setdefault("MIGRAR_AL_ARRANCAR", "1")

COLUMNAS = [
    "no_inventario", "area", "np", "numero_economico", "placas", "unidad", "marca",
    "modelo", "color", "descripcion", "serie", "no_motor", "estado",
]


def _app():
    from app import create_app
    return create_app()


def exportar(ruta):
    from models import Vehiculo

    os.environ["MIGRAR_AL_ARRANCAR"] = "0"  # solo lee: no toca la base de origen
    with _app().app_context():
        vehiculos = Vehiculo.query.order_by(Vehiculo.area, Vehiculo.no_inventario).all()
        with open(ruta, "w", encoding="utf-8-sig", newline="") as f:
            w = csv.DictWriter(f, fieldnames=COLUMNAS)
            w.writeheader()
            for v in vehiculos:
                fila = {c: getattr(v, c) for c in COLUMNAS}
                # "En mantenimiento" depende de los servicios de esta base, que no viajan
                if fila["estado"] == "mantenimiento":
                    fila["estado"] = "activo"
                w.writerow({k: ("" if x is None else x) for k, x in fila.items()})
        areas = len({v.area for v in vehiculos if v.area})
        print(f"Exportados {len(vehiculos)} vehículos de {areas} áreas a {ruta}")


def _limpio(valor, largo):
    valor = " ".join((valor or "").split())
    return valor[:largo] or None


def cargar(ruta):
    from extensions import db
    from models import Vehiculo

    with open(ruta, encoding="utf-8-sig", newline="") as f:
        filas = list(csv.DictReader(f))
    faltan = [c for c in ("no_inventario", "area") if filas and c not in filas[0]]
    if not filas or faltan:
        sys.exit("El archivo está vacío o le faltan las columnas no_inventario y area")

    with _app().app_context():
        existentes = {n for (n,) in db.session.query(Vehiculo.no_inventario)}
        nuevos, repetidos, errores = 0, 0, []
        for i, fila in enumerate(filas, start=2):  # renglón 1 = encabezados
            inventario = _limpio(fila.get("no_inventario"), 50)
            area = _limpio(fila.get("area"), 100)
            if not inventario or not area:
                errores.append(f"renglón {i}: falta el número de inventario o el área")
                continue
            if inventario in existentes:
                repetidos += 1
                continue
            np_txt = (fila.get("np") or "").strip()
            if np_txt and not np_txt.isdigit():
                errores.append(f"renglón {i}: el No. progresivo debe ser un número")
                continue
            estado = (fila.get("estado") or "activo").strip().lower()
            db.session.add(Vehiculo(
                no_inventario=inventario,
                area=area,
                np=int(np_txt) if np_txt else None,
                numero_economico=_limpio(fila.get("numero_economico"), 50),
                placas=_limpio(fila.get("placas"), 30),
                unidad=_limpio(fila.get("unidad"), 150),
                marca=_limpio(fila.get("marca"), 100),
                modelo=_limpio(fila.get("modelo"), 30),
                color=_limpio(fila.get("color"), 50),
                descripcion=_limpio(fila.get("descripcion"), 255),
                serie=_limpio(fila.get("serie"), 100),
                no_motor=_limpio(fila.get("no_motor"), 100),
                estado="baja" if estado == "baja" else "activo",
            ))
            existentes.add(inventario)
            nuevos += 1
        if errores:
            db.session.rollback()
            print("No se cargó nada. Corrige el archivo:")
            for e in errores:
                print("  -", e)
            sys.exit(1)
        db.session.commit()
        print(f"Cargados {nuevos} vehículos nuevos. Ya existían (se saltaron): {repetidos}.")


if __name__ == "__main__":
    if len(sys.argv) != 3 or sys.argv[1] not in ("exportar", "cargar"):
        sys.exit("Uso: python vehiculos_iniciales.py exportar|cargar archivo.csv")
    (exportar if sys.argv[1] == "exportar" else cargar)(sys.argv[2])
