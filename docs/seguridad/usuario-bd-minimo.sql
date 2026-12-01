-- docs/seguridad/usuario-bd-minimo.sql
-- Usuario de base de datos con privilegios mínimos para la API (I-02).
-- Se ejecuta UNA vez, a mano, con el usuario administrador de la BD
-- (en Aiven: avnadmin). No se corre automáticamente.
--
-- La API con este usuario solo puede leer y escribir datos: no puede crear,
-- modificar ni borrar tablas. Las migraciones se hacen aparte con migrar.py y
-- el usuario administrador (DB_MIGRACION_USER / DB_MIGRACION_PASSWORD).
--
-- 1. Cambia <BASE> por el nombre de la base (en Aiven: defaultdb) y
--    <CONTRASEÑA_LARGA> por una contraseña nueva y larga (no la reutilices).
-- 2. Ejecuta las sentencias.
-- 3. En Render (servicio de la API): DB_USER=parque_app, DB_PASSWORD=<la nueva>,
--    MIGRAR_AL_ARRANCAR=0. Antes de cada despliegue que agregue columnas, corre
--    `python migrar.py` con el usuario administrador.

CREATE USER IF NOT EXISTS 'parque_app'@'%' IDENTIFIED BY '<CONTRASEÑA_LARGA>' REQUIRE SSL;

GRANT SELECT, INSERT, UPDATE, DELETE ON `<BASE>`.* TO 'parque_app'@'%';

-- Para revisar lo que quedó:
-- SHOW GRANTS FOR 'parque_app'@'%';
