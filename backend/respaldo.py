# backend/respaldo.py
# Respaldos CIFRADOS de la base de datos (AES-256-GCM, clave derivada de una
# contraseña con scrypt). El respaldo nunca se escribe en claro: mysqldump se
# lee en memoria y se cifra antes de guardarlo.
#
# Uso (desde backend/):
#   python respaldo.py crear [carpeta]           → ../respaldos/<base>-AAAA-MM-DD_HH-MM.sql.enc
#   python respaldo.py cifrar <archivo.sql>      → <archivo.sql>.enc (el original no se borra)
#   python respaldo.py descifrar <archivo.enc> [salida.sql]
#   python respaldo.py verificar <archivo.enc>   → comprueba la contraseña y que el archivo esté íntegro
#
# La contraseña del respaldo se pide en pantalla (o se toma de RESPALDO_CLAVE).
# Guárdala en un lugar seguro y distinto al de los respaldos: sin ella no se
# pueden recuperar. La conexión sale del .env; la contraseña de la BD se pasa a
# mysqldump por variable de entorno, no en la línea de comandos.
# mysqldump: MYSQLDUMP en el .env, o en el PATH, o el de XAMPP.
import getpass
import os
import shutil
import subprocess
import sys
from datetime import datetime

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt
from dotenv import load_dotenv

AQUI = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(AQUI, ".env"))

MAGIA = b"PVRESP1\n"          # identifica el formato
SAL, NONCE = 16, 12
MIN_CLAVE = 12


def _llave(clave, sal):
    return Scrypt(salt=sal, length=32, n=2 ** 15, r=8, p=1).derive(clave.encode("utf-8"))


def cifrar_bytes(datos, clave):
    sal, nonce = os.urandom(SAL), os.urandom(NONCE)
    return MAGIA + sal + nonce + AESGCM(_llave(clave, sal)).encrypt(nonce, datos, MAGIA)


def descifrar_bytes(datos, clave):
    if not datos.startswith(MAGIA):
        raise ValueError("El archivo no es un respaldo cifrado de este sistema")
    i = len(MAGIA)
    sal, nonce, cuerpo = datos[i:i + SAL], datos[i + SAL:i + SAL + NONCE], datos[i + SAL + NONCE:]
    try:
        return AESGCM(_llave(clave, sal)).decrypt(nonce, cuerpo, MAGIA)
    except InvalidTag:
        raise ValueError("Contraseña incorrecta o archivo dañado") from None


def _pedir_clave(confirmar):
    clave = os.getenv("RESPALDO_CLAVE")
    if clave:
        return clave
    clave = getpass.getpass("Contraseña del respaldo: ")
    if confirmar:
        if len(clave) < MIN_CLAVE:
            sys.exit(f"✗ Usa al menos {MIN_CLAVE} caracteres")
        if getpass.getpass("Repítela: ") != clave:
            sys.exit("✗ Las contraseñas no coinciden")
    return clave


def _mysqldump():
    candidatos = [os.getenv("MYSQLDUMP"), shutil.which("mysqldump"), r"C:\xampp\mysql\bin\mysqldump.exe"]
    for c in candidatos:
        if c and os.path.exists(c):
            return c
    sys.exit("✗ No se encontró mysqldump. Indica su ruta en MYSQLDUMP dentro del .env")


def _guardar(ruta, datos):
    # Solo el usuario actual puede leerlo (en Linux/Mac; en Windows hereda los permisos de la carpeta)
    fd = os.open(ruta, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "wb") as f:
        f.write(datos)


def crear(carpeta=None):
    carpeta = carpeta or os.path.join(AQUI, "..", "respaldos")
    os.makedirs(carpeta, exist_ok=True)
    base = os.getenv("DB_NAME")
    clave = _pedir_clave(confirmar=True)
    comando = [_mysqldump(), "-h", os.getenv("DB_HOST", "127.0.0.1"), "-P", os.getenv("DB_PORT", "3306"),
               "-u", os.getenv("DB_USER", ""), "--single-transaction", "--routines", "--default-character-set=utf8mb4"]
    if os.getenv("DB_SSL_CA"):
        comando += [f"--ssl-ca={os.getenv('DB_SSL_CA')}"]
    comando.append(base)
    r = subprocess.run(comando, capture_output=True, env=dict(os.environ, MYSQL_PWD=os.getenv("DB_PASSWORD", "")))
    if r.returncode != 0 or not r.stdout.strip():
        sys.exit("✗ mysqldump falló: " + r.stderr.decode("utf-8", "replace")[:300])
    ruta = os.path.join(carpeta, f"{base}-{datetime.now():%Y-%m-%d_%H-%M}.sql.enc")
    _guardar(ruta, cifrar_bytes(r.stdout, clave))
    print(f"✓ Respaldo cifrado: {os.path.abspath(ruta)} ({len(r.stdout) // 1024} KB sin cifrar)")


def cifrar(archivo):
    clave = _pedir_clave(confirmar=True)
    with open(archivo, "rb") as f:
        datos = f.read()
    _guardar(archivo + ".enc", cifrar_bytes(datos, clave))
    print(f"✓ Cifrado: {archivo}.enc")
    print("  El archivo original NO se borró. Cuando compruebes el cifrado con «verificar», bórralo tú.")


def descifrar(archivo, salida=None):
    clave = _pedir_clave(confirmar=False)
    with open(archivo, "rb") as f:
        datos = descifrar_bytes(f.read(), clave)
    salida = salida or (archivo[:-4] if archivo.endswith(".enc") else archivo + ".sql")
    _guardar(salida, datos)
    print(f"✓ Descifrado en {salida}. Bórralo cuando termines de usarlo.")


def verificar(archivo):
    clave = _pedir_clave(confirmar=False)
    with open(archivo, "rb") as f:
        datos = descifrar_bytes(f.read(), clave)
    termina_bien = b"-- Dump completed" in datos[-200:]
    print(f"✓ Contraseña correcta y archivo íntegro ({len(datos) // 1024} KB)."
          + ("" if termina_bien else " Aviso: no parece un respaldo completo de mysqldump."))


def main(args):
    acciones = {"crear": (crear, 0, 1), "cifrar": (cifrar, 1, 1), "descifrar": (descifrar, 1, 2), "verificar": (verificar, 1, 1)}
    if not args or args[0] not in acciones:
        print(__doc__ if __doc__ else "Uso: python respaldo.py crear|cifrar|descifrar|verificar …")
        return 2
    fn, minimo, maximo = acciones[args[0]]
    if not minimo <= len(args) - 1 <= maximo:
        print("Faltan o sobran datos. Revisa el uso al inicio de respaldo.py")
        return 2
    try:
        fn(*args[1:])
    except FileExistsError as e:
        print(f"✗ Ya existe {e.filename}: no se sobreescribe ningún respaldo")
        return 1
    except FileNotFoundError as e:
        print(f"✗ No existe el archivo {e.filename}")
        return 1
    except ValueError as e:
        print(f"✗ {e}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
