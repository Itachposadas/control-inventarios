# backend/app.py
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.middleware.proxy_fix import ProxyFix
from config import Config
from extensions import db, jwt
from routes.auth import auth_bp
from routes.vehiculos import vehiculos_bp
from routes.dashboard import dashboard_bp
from routes.usuarios import usuarios_bp
from routes.solicitudes import solicitudes_bp
from routes.general import general_bp
from routes.reportes import reportes_bp
from routes.fotos import fotos_bp
from routes.foraneas import foraneas_bp
from routes.roles import roles_bp
from routes.herramientas import herramientas_bp
from routes.peticiones import area_bp, peticiones_bp, publico_bp
from routes.ordenes_compra import ordenes_compra_bp
from routes.historial import historial_bp
from routes.almacen import almacen_bp
from routes.coordinacion import coordinacion_bp, cargar_titular_inicial
from routes.logos import logos_bp
from routes.configuracion import configuracion_bp
from routes.textos import textos_bp
from routes.modulos import modulos_bp
from routes.campos import campos_bp
from routes.catalogos import catalogos_bp
from routes.aviso import aviso_bp
from routes.inicio import inicio_bp
from routes.colores import colores_bp
import validacion
import vigencia

# Columnas agregadas a tablas que ya existían. create_all() no las añade,
# así que se agregan al arrancar si faltan (solo agrega, nunca borra datos).
COLUMNAS_NUEVAS = [
    ("vehiculos", "color", "VARCHAR(50) NULL"),
    ("solicitudes", "total_birlos", "INT NULL"),
    ("solicitudes", "hoja_no", "INT NULL"),
    ("solicitudes", "hoja_total", "INT NULL"),
    ("usuarios", "rol_id", "INT NULL"),
    ("usuarios", "area", "VARCHAR(100) NULL"),
    ("peticiones_servicio", "creado_por_id", "INT NULL"),
    ("peticiones_servicio", "solicitante_nombre", "VARCHAR(120) NULL"),
    ("peticiones_servicio", "solicitante_firma", "MEDIUMTEXT NULL"),
    ("peticiones_servicio", "mecanico_nombre", "VARCHAR(120) NULL"),
    ("peticiones_servicio", "mecanico_firma", "MEDIUMTEXT NULL"),
    ("peticiones_servicio", "recibida_at", "DATETIME NULL"),
    ("solicitudes", "acciones_a_realizar", "TEXT NULL"),
    ("solicitudes", "ingreso_at", "DATETIME NULL"),
    ("solicitudes", "operador", "VARCHAR(150) NULL"),
    ("ordenes_compra", "autoriza_nombre", "VARCHAR(120) NULL"),
    ("ordenes_compra", "autoriza_firma", "MEDIUMTEXT NULL"),
    ("usuarios", "debe_cambiar_password", "BOOLEAN NOT NULL DEFAULT 0"),
    ("usuarios", "intentos_fallidos", "INT NOT NULL DEFAULT 0"),
    ("usuarios", "bloqueado_hasta", "DATETIME NULL"),
    ("peticiones_servicio", "descripcion_falla", "TEXT NULL"),
    ("peticiones_servicio", "archivada_at", "DATETIME NULL"),
    # Seguridad: versión de sesión (revocar tokens) y código de la consulta pública
    ("usuarios", "token_version", "INT NOT NULL DEFAULT 0"),
    ("peticiones_servicio", "codigo_consulta", "VARCHAR(12) NULL"),
    # Herramientas dadas de baja (perdidas o rotas) sin borrar su historial de préstamos
    ("herramientas", "baja_at", "DATETIME NULL"),
    ("herramientas", "baja_motivo", "VARCHAR(200) NULL"),
    # Registro directo de parque vehicular (operación interna)
    ("solicitudes", "modalidad", "VARCHAR(10) NOT NULL DEFAULT 'completa'"),
    ("solicitudes", "motivo_ingreso", "VARCHAR(200) NULL"),
    ("solicitudes", "descripcion_falla", "TEXT NULL"),
]

def _codigos_consulta(app):
    """Da código de consulta a las solicitudes que no lo tienen (las anteriores al cambio).
    Solo llena el campo vacío; no cambia folios ni ningún otro dato."""
    from models import PeticionServicio, nuevo_codigo_consulta

    faltan = PeticionServicio.query.filter(PeticionServicio.codigo_consulta.is_(None)).all()
    for p in faltan:
        p.codigo_consulta = nuevo_codigo_consulta()
    if faltan:
        db.session.commit()
        app.logger.info("Código de consulta asignado a %d solicitudes", len(faltan))

# Valores que debe aceptar la columna usuarios.role (ENUM de MySQL)
ROLES_COLUMNA = ("admin", "almacen", "mecanico", "area", "superusuario")


def _ampliar_roles(app):
    """Agrega a usuarios.role los roles que falten ('area', 'superusuario'). Solo amplía, no borra valores."""
    if db.engine.dialect.name != "mysql":
        return
    with db.engine.begin() as conn:
        tipo = conn.execute(db.text(
            "SELECT COLUMN_TYPE FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'role'"
        )).scalar() or ""
        if all(f"'{r}'" in tipo for r in ROLES_COLUMNA):
            return
        valores = ",".join(f"'{r}'" for r in ROLES_COLUMNA)
        conn.execute(db.text(
            f"ALTER TABLE usuarios MODIFY COLUMN role ENUM({valores}) NOT NULL DEFAULT 'mecanico'"
        ))
    app.logger.info("Roles de usuarios.role actualizados: %s", ", ".join(ROLES_COLUMNA))


def _ampliar_estados_peticion(app):
    """Agrega 'vencida' al ENUM de peticiones_servicio.estado si falta (solo amplía)."""
    if db.engine.dialect.name != "mysql":
        return
    with db.engine.begin() as conn:
        tipo = conn.execute(db.text(
            "SELECT COLUMN_TYPE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() "
            "AND TABLE_NAME = 'peticiones_servicio' AND COLUMN_NAME = 'estado'"
        )).scalar() or ""
        if not tipo or "'vencida'" in tipo:
            return
        conn.execute(db.text(
            "ALTER TABLE peticiones_servicio MODIFY COLUMN estado "
            "ENUM('pendiente','atendida','descartada','vencida') NOT NULL DEFAULT 'pendiente'"
        ))
    app.logger.info("Estado 'vencida' agregado a peticiones_servicio.estado")


# Pasos del servicio. Antes: recibida → diagnostico → reparacion → completada → entregada
ESTADOS_SERVICIO = ("diagnostico", "ingreso", "compra", "reparacion", "entregada")


def _migrar_estados_servicio(app):
    """Pasa solicitudes.estado a los pasos nuevos (solo una vez).
    recibida → diagnostico (ya tenían el formato de ingreso; les falta el diagnóstico)
    completada → reparacion (les falta el formato de entrega)."""
    if db.engine.dialect.name != "mysql":
        return
    with db.engine.begin() as conn:
        tipo = conn.execute(db.text(
            "SELECT COLUMN_TYPE FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'solicitudes' AND COLUMN_NAME = 'estado'"
        )).scalar() or ""
        if "'ingreso'" in tipo and "'completada'" not in tipo:
            return
        todos = ",".join(f"'{e}'" for e in ("recibida", "completada", *ESTADOS_SERVICIO))
        conn.execute(db.text(f"ALTER TABLE solicitudes MODIFY COLUMN estado ENUM({todos}) NOT NULL"))
        conn.execute(db.text("UPDATE solicitudes SET estado = 'diagnostico' WHERE estado = 'recibida'"))
        conn.execute(db.text("UPDATE solicitudes SET estado = 'reparacion' WHERE estado = 'completada'"))
        # Los servicios anteriores ya llenaron el formato de ingreso al abrirse
        conn.execute(db.text(
            "UPDATE solicitudes SET ingreso_at = fecha_ingreso WHERE ingreso_at IS NULL AND checklist IS NOT NULL"
        ))
        nuevos = ",".join(f"'{e}'" for e in ESTADOS_SERVICIO)
        conn.execute(db.text(
            f"ALTER TABLE solicitudes MODIFY COLUMN estado ENUM({nuevos}) NOT NULL DEFAULT 'diagnostico'"
        ))
    app.logger.info("solicitudes.estado migrado a los pasos nuevos")


def _precio_opcional(app):
    """El precio unitario de los materiales lo captura el admin después: puede ir vacío."""
    if db.engine.dialect.name != "mysql":
        return
    with db.engine.begin() as conn:
        nulo = conn.execute(db.text(
            "SELECT IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() "
            "AND TABLE_NAME = 'peticiones_materiales' AND COLUMN_NAME = 'precio_unitario'"
        )).scalar()
        if nulo != "NO":
            return
        conn.execute(db.text("ALTER TABLE peticiones_materiales MODIFY COLUMN precio_unitario DECIMAL(12,2) NULL"))
    app.logger.info("peticiones_materiales.precio_unitario ahora es opcional")


def _email_opcional(app):
    """Permite usuarios.email vacío (cuentas de área sin correo). Solo relaja la columna."""
    if db.engine.dialect.name != "mysql":
        return
    with db.engine.begin() as conn:
        nulo = conn.execute(db.text(
            "SELECT IS_NULLABLE FROM information_schema.COLUMNS "
            "WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'usuarios' AND COLUMN_NAME = 'email'"
        )).scalar()
        if nulo == "YES":
            return
        conn.execute(db.text("ALTER TABLE usuarios MODIFY COLUMN email VARCHAR(120) NULL"))
    app.logger.info("usuarios.email ahora es opcional")


def _agregar_columnas_faltantes(app):
    inspector = db.inspect(db.engine)
    for tabla, columna, tipo in COLUMNAS_NUEVAS:
        existentes = {c["name"] for c in inspector.get_columns(tabla)}
        if columna not in existentes:
            with db.engine.begin() as conn:
                conn.execute(db.text(f"ALTER TABLE {tabla} ADD COLUMN {columna} {tipo}"))
            app.logger.info("Columna agregada: %s.%s", tabla, columna)


def _cargar_catalogo_herramientas(app):
    """Llena el catálogo de herramientas la primera vez (si está vacío y nunca se ha prestado nada)."""
    from models import Herramienta, PrestamoItem
    from catalogo_herramientas import HERRAMIENTAS_INICIALES

    if Herramienta.query.first() or PrestamoItem.query.first():
        return
    db.session.add_all(Herramienta(nombre=n, cantidad=c) for n, c in HERRAMIENTAS_INICIALES)
    db.session.commit()
    app.logger.info("Catálogo de herramientas cargado (%d)", len(HERRAMIENTAS_INICIALES))


def _superusuario_inicial(app):
    """Primer superusuario en un servidor sin consola (ej. Render): si no hay
    ninguno y el entorno trae SUPERUSUARIO_INICIAL=<usuario> y
    SUPERUSUARIO_PASSWORD=<contraseña>, se crea esa cuenta. La contraseña es
    temporal: se pide cambiarla al entrar. Con uno ya registrado no hace nada."""
    import os
    from models import Usuario
    from seguridad import error_password

    username = (os.getenv("SUPERUSUARIO_INICIAL") or "").strip()
    password = os.getenv("SUPERUSUARIO_PASSWORD") or ""
    if not username or Usuario.query.filter(Usuario.role == "superusuario").first():
        return
    if Usuario.query.filter(Usuario.username == username).first():
        app.logger.warning("SUPERUSUARIO_INICIAL: ya existe una cuenta '%s'; elige otro nombre", username)
        return
    error = error_password(password, username)
    if error:
        app.logger.warning("SUPERUSUARIO_PASSWORD no es válida: %s", error)
        return
    user = Usuario(username=username, nombre_completo="Superusuario", role="superusuario",
                   activo=True, debe_cambiar_password=True)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    app.logger.info("Superusuario '%s' creado", username)


def migrar(app):
    """Crea las tablas y columnas que falten y completa los datos nuevos.
    Solo agrega: no borra tablas, columnas ni registros."""
    with app.app_context():
        import models  # noqa: F401  (registra todos los modelos)
        db.create_all()
        _agregar_columnas_faltantes(app)
        _migrar_estados_servicio(app)
        _ampliar_roles(app)
        _ampliar_estados_peticion(app)
        _email_opcional(app)
        _precio_opcional(app)
        _codigos_consulta(app)
        _cargar_catalogo_herramientas(app)
        cargar_titular_inicial(app)
        _superusuario_inicial(app)


# Cabeceras de seguridad de todas las respuestas de la API. La API solo devuelve
# JSON e imágenes: no necesita cargar scripts ni dejarse incrustar en otra página.
CABECERAS_SEGURIDAD = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
    "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Detrás del proxy de Render: la IP real del cliente es la que agrega el
    # proxy al final de X-Forwarded-For. PROXY_HOPS = cuántos proxies hay
    # delante (1 en Render; 0 en local sin proxy). Ver /api/diagnostico/ip.
    if Config.PROXY_HOPS > 0:
        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=Config.PROXY_HOPS, x_proto=Config.PROXY_HOPS)

    # La sesión viaja en la cabecera Authorization (no en cookies): sin credenciales CORS
    CORS(
        app,
        resources={r"/api/*": {"origins": Config.CORS_ORIGINS}},
        supports_credentials=False,
    )

    @app.after_request
    def _cabeceras_seguridad(resp):
        for nombre, valor in CABECERAS_SEGURIDAD.items():
            resp.headers.setdefault(nombre, valor)
        # Los datos de la API no se guardan en caché (fotos y logotipos ponen la suya)
        resp.headers.setdefault("Cache-Control", "no-store")
        return resp

    db.init_app(app)
    jwt.init_app(app)
    # Revisión de datos antes de guardar y respuestas de error en JSON
    validacion.registrar(app)
    # Cancela las solicitudes cuya unidad no llegó a tiempo (máx. una vez por minuto)
    vigencia.registrar(app)

    app.register_blueprint(auth_bp)
    app.register_blueprint(vehiculos_bp)
    app.register_blueprint(dashboard_bp)
    app.register_blueprint(usuarios_bp)
    app.register_blueprint(solicitudes_bp)
    app.register_blueprint(general_bp)
    app.register_blueprint(reportes_bp)
    app.register_blueprint(fotos_bp)
    app.register_blueprint(foraneas_bp)
    app.register_blueprint(roles_bp)
    app.register_blueprint(herramientas_bp)
    app.register_blueprint(area_bp)
    app.register_blueprint(peticiones_bp)
    app.register_blueprint(publico_bp)
    app.register_blueprint(ordenes_compra_bp)
    app.register_blueprint(historial_bp)
    app.register_blueprint(almacen_bp)
    app.register_blueprint(coordinacion_bp)
    app.register_blueprint(logos_bp)
    app.register_blueprint(configuracion_bp)
    app.register_blueprint(textos_bp)
    app.register_blueprint(modulos_bp)
    app.register_blueprint(campos_bp)
    app.register_blueprint(catalogos_bp)
    app.register_blueprint(aviso_bp)
    app.register_blueprint(inicio_bp)
    app.register_blueprint(colores_bp)

    # Módulos apagados por el superusuario: sus rutas responden 403
    from modulos import bloqueo_de_modulo

    @app.before_request
    def _modulo_apagado():
        msg = bloqueo_de_modulo(request.blueprint, request.method)
        if msg:
            return jsonify({"msg": msg, "codigo": "modulo_desactivado"}), 403

    # Crea las tablas y columnas que falten al arrancar (no modifica ni borra
    # lo que ya existe). Con MIGRAR_AL_ARRANCAR=0 no se hace aquí: las
    # migraciones se corren aparte con migrar.py y un usuario de BD con permisos
    # de estructura, y la API usa uno que solo lee y escribe datos.
    if Config.MIGRAR_AL_ARRANCAR:
        try:
            migrar(app)
        except Exception as e:
            app.logger.error("No se pudieron crear las tablas: %s", e)

    # Diagnóstico (solo admin): qué IP ve el servidor, para comprobar PROXY_HOPS
    # después de desplegar. No muestra datos de nadie más que de quien consulta.
    from auth_utils import role_required

    @app.route("/api/diagnostico/ip")
    @role_required("admin")
    def diagnostico_ip():
        return jsonify({
            "ip_detectada": request.remote_addr,
            # Cadena completa: el último valor lo agrega Render; los anteriores, el cliente o otros proxies
            "x_forwarded_for": request.headers.get("X-Forwarded-For"),
            "conexion_directa": request.environ.get("werkzeug.proxy_fix.orig", {}).get("REMOTE_ADDR"),
            "proxy_hops": Config.PROXY_HOPS,
        })

    # Foto demasiado grande (MAX_CONTENT_LENGTH) → mensaje claro en JSON
    @app.errorhandler(413)
    def archivo_grande(_e):
        return jsonify({"msg": "La foto es demasiado grande (máximo 10 MB)"}), 413

    @app.route("/api/health")
    def health():
        try:
            db.session.execute(db.text("SELECT 1"))
            return jsonify({"status": "ok", "db": "connected"})
        except Exception as e:
            # El detalle va solo al log del servidor (puede incluir datos de conexión)
            app.logger.error("Sin conexión a la base de datos: %s", e)
            db.session.rollback()
            return jsonify({
                "status": "degraded",
                "db": "disconnected",
            }), 503

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="127.0.0.1", port=5000, debug=Config.DEBUG)