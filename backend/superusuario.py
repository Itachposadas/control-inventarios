# backend/superusuario.py
# Crea la primera cuenta de superusuario: el rol que configura el sistema
# (usuarios, logotipos, titular de la coordinación, modo de operación...).
# Los administradores no pueden crear superusuarios; una vez que existe uno,
# él mismo puede dar de alta a otros desde Usuarios.
#
# Uso (desde backend/):
#   python superusuario.py crear   → cuenta nueva (pide los datos)
#   python superusuario.py lista   → muestra los superusuarios
#
# Si la API corre con MIGRAR_AL_ARRANCAR=0, corre antes "python migrar.py".
import getpass
import sys

from app import create_app
from extensions import db
from models import Usuario
from seguridad import error_password
from validacion import es_email, es_usuario, texto

USO = (
    "Uso:\n"
    "  python superusuario.py crear\n"
    "  python superusuario.py lista"
)


def _preguntar(etiqueta, validar, obligatorio=True):
    while True:
        valor = (texto(input(f"{etiqueta}: ")) or "")
        if not valor and not obligatorio:
            return None
        error = validar(valor)
        if not error:
            return valor
        print(f"  ✗ {error}")


def _crear():
    def val_usuario(v):
        if not es_usuario(v):
            return "De 3 a 50 caracteres: letras sin acentos, números, punto, guion o guion bajo"
        if Usuario.query.filter(Usuario.username == v).first():
            return "Ese nombre de usuario ya existe"
        return None

    def val_email(v):
        if not es_email(v.lower()):
            return "Escribe un correo válido"
        if Usuario.query.filter(Usuario.email == v.lower()).first():
            return "Ese correo ya está registrado"
        return None

    username = _preguntar("Nombre de usuario", val_usuario)
    nombre = _preguntar("Nombre completo", lambda v: None if len(v) <= 150 else "Máximo 150 caracteres")
    email = _preguntar("Correo", val_email).lower()
    while True:
        password = getpass.getpass("Contraseña: ")
        error = error_password(password, username)
        if error:
            print(f"  ✗ {error}")
            continue
        if getpass.getpass("Repite la contraseña: ") != password:
            print("  ✗ Las contraseñas no coinciden")
            continue
        break

    user = Usuario(username=username, email=email, nombre_completo=nombre, role="superusuario",
                   activo=True, debe_cambiar_password=False)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    print(f"✓ Superusuario '{username}' creado")
    return 0


def _lista():
    usuarios = Usuario.query.filter(Usuario.role == "superusuario").order_by(Usuario.username).all()
    if not usuarios:
        print("No hay superusuarios. Crea uno con: python superusuario.py crear")
    for u in usuarios:
        estado = "activo" if u.activo else "DESACTIVADO"
        print(f"  {u.username:<20} {u.nombre_completo or '':<40} {estado}")
    return 0


def main(args):
    if args not in (["crear"], ["lista"]):
        print(USO)
        return 1
    app = create_app()
    with app.app_context():
        try:
            return _crear() if args[0] == "crear" else _lista()
        except KeyboardInterrupt:
            print("\nCancelado; no se guardó nada")
            return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
