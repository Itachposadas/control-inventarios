// src/App.jsx
import { lazy, Suspense, useLayoutEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ROLES } from "./config/roles";
import RoleRoute from "./components/RoleRoute";
import RequiereModulo from "./components/RequiereModulo";
import ErrorBoundary from "./components/ErrorBoundary";
import { aplicarTemaDeRuta } from "./config/tema";
import { PANTALLAS } from "./config/pantallas";

// Inicio y login cargan de inmediato; las demás pantallas se descargan al abrirlas
// (una cuenta de área no baja las pantallas del admin ni las gráficas)
import Inicio from "./pages/Inicio";
import Login from "./pages/Login";
const AvisoPrivacidad = lazy(PANTALLAS.AvisoPrivacidad);

const AdminDashboard = lazy(PANTALLAS.AdminDashboard);
const MecanicoDashboard = lazy(PANTALLAS.MecanicoDashboard);

// Módulo de vehículos (solo admin)
const VehiculosList = lazy(PANTALLAS.VehiculosList);
const VehiculoDetail = lazy(PANTALLAS.VehiculoDetail);

// Módulo de usuarios (admin)
const UsuariosList = lazy(PANTALLAS.UsuariosList);
const UsuarioDetail = lazy(PANTALLAS.UsuarioDetail);

// Módulo de solicitudes (admin y mecánico)
const SolicitudesList = lazy(PANTALLAS.SolicitudesList);
const FormatoIngreso = lazy(PANTALLAS.FormatoIngreso);
const SolicitudDetail = lazy(PANTALLAS.SolicitudDetail);
const EvidenciaFotografica = lazy(PANTALLAS.EvidenciaFotografica);

// Órdenes de reparación en taller foráneo (mecánico genera, admin consulta)
const OrdenesForaneas = lazy(PANTALLAS.OrdenesForaneas);
const OrdenForanea = lazy(PANTALLAS.OrdenForanea);

// Solicitudes que mandan las áreas desde la página de inicio
const PeticionesAreas = lazy(PANTALLAS.PeticionesAreas);

// Órdenes de compra: las manda el mecánico, las atiende administración (admin)
const OrdenesCompra = lazy(PANTALLAS.OrdenesCompra);

// Historial de servicios por vehículo (admin y parque vehicular)
const HistorialServicios = lazy(PANTALLAS.HistorialServicios);

// Préstamo de herramientas (solo mecánico)
const PrestamoHerramientas = lazy(PANTALLAS.PrestamoHerramientas);

// Almacén: solo parque vehicular (el admin no lo maneja)
const Almacen = lazy(PANTALLAS.Almacen);

// Configuración del sistema (solo el superusuario): panel, titular de la
// coordinación, logotipos y modo de funcionamiento
const SistemaPanel = lazy(PANTALLAS.SistemaPanel);
const Coordinacion = lazy(PANTALLAS.Coordinacion);
const Logotipos = lazy(PANTALLAS.Logotipos);
const Textos = lazy(PANTALLAS.Textos);
const Modulos = lazy(PANTALLAS.Modulos);
const Campos = lazy(PANTALLAS.Campos);
const Catalogos = lazy(PANTALLAS.Catalogos);
const AvisoEditor = lazy(PANTALLAS.AvisoEditor);
const InicioEditor = lazy(PANTALLAS.InicioEditor);
const Colores = lazy(PANTALLAS.Colores);
const Configuracion = lazy(PANTALLAS.Configuracion);
// Registro directo de parque vehicular en operación interna
const RegistroDirecto = lazy(PANTALLAS.RegistroDirecto);

// Reportes (solo admin)
const Reportes = lazy(PANTALLAS.Reportes);

// Cuenta de un área: solo hace solicitudes
const NuevaSolicitud = lazy(PANTALLAS.NuevaSolicitud);
const Seguimiento = lazy(PANTALLAS.Seguimiento);

// Mi cuenta y ayuda (todos los roles)
const MiCuenta = lazy(PANTALLAS.MiCuenta);
const CambiarPassword = lazy(PANTALLAS.CambiarPassword);
const Ayuda = lazy(PANTALLAS.Ayuda);

// Placeholder para subrutas no implementadas aún
const EnConstruccion = lazy(PANTALLAS.EnConstruccion);

const { ADMIN, MECANICO, AREA, SUPERUSUARIO } = ROLES;

// Si una pantalla falla, muestra un aviso en lugar de dejar la página en blanco.
// Al cambiar de ruta se vuelve a intentar.
function ProtegerPantallas({ children }) {
  const location = useLocation();
  // Inicio, login y aviso de privacidad van siempre en claro; el resto, con el
  // tema elegido. Antes de dibujar la página nueva, para que no parpadee.
  useLayoutEffect(() => aplicarTemaDeRuta(), [location.pathname]);
  return (
    <ErrorBoundary resetKey={location.pathname}>
      {/* Mientras llega una pantalla: solo el fondo (suele tardar menos que un spinner en parpadear) */}
      <Suspense fallback={<div className="min-h-screen bg-fondo" />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

// Atajo: <Route path=... element={solo([ADMIN], <Pagina />)} />
const solo = (roles, element) => <RoleRoute allowed={roles}>{element}</RoleRoute>;
// Pantalla de un módulo que el superusuario puede apagar (config/modulos.js)
const deModulo = (clave, roles, element) => solo(roles, <RequiereModulo clave={clave}>{element}</RequiereModulo>);

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ProtegerPantallas>
        <Routes>
          {/* ══════════ PÚBLICAS ══════════ */}
          {/* Inicio: explica cómo pedir servicio; cada área entra con su cuenta */}
          <Route path="/" element={<Inicio />} />
          <Route path="/login" element={<Login />} />
          <Route path="/aviso-privacidad" element={<AvisoPrivacidad />} />
          {/* Contraseña temporal o débil: se cambia antes de entrar al sistema */}
          <Route path="/cambiar-password" element={<CambiarPassword />} />

          {/* ══════════ SUPERUSUARIO: configuración del sistema ══════════ */}
          <Route path="/sistema" element={solo([SUPERUSUARIO], <SistemaPanel />)} />
          <Route path="/sistema/usuarios" element={solo([SUPERUSUARIO], <UsuariosList />)} />
          <Route path="/sistema/usuarios/:id" element={solo([SUPERUSUARIO], <UsuarioDetail />)} />
          <Route path="/sistema/coordinacion" element={solo([SUPERUSUARIO], <Coordinacion />)} />
          <Route path="/sistema/logos" element={solo([SUPERUSUARIO], <Logotipos />)} />
          <Route path="/sistema/textos" element={solo([SUPERUSUARIO], <Textos />)} />
          <Route path="/sistema/modulos" element={solo([SUPERUSUARIO], <Modulos />)} />
          <Route path="/sistema/campos" element={solo([SUPERUSUARIO], <Campos />)} />
          <Route path="/sistema/catalogos" element={solo([SUPERUSUARIO], <Catalogos />)} />
          <Route path="/sistema/aviso" element={solo([SUPERUSUARIO], <AvisoEditor />)} />
          <Route path="/sistema/inicio" element={solo([SUPERUSUARIO], <InicioEditor />)} />
          <Route path="/sistema/colores" element={solo([SUPERUSUARIO], <Colores />)} />
          <Route path="/sistema/configuracion" element={solo([SUPERUSUARIO], <Configuracion />)} />
          <Route path="/sistema/mi-cuenta" element={solo([SUPERUSUARIO], <MiCuenta />)} />
          <Route path="/sistema/ayuda" element={solo([SUPERUSUARIO], <Ayuda />)} />

          {/* ══════════ ADMIN ══════════ */}
          <Route path="/admin" element={solo([ADMIN], <AdminDashboard />)} />

          {/* El admin no llena solicitudes: solo abre el detalle desde el historial
              del vehículo para capturar el costo y registrar la entrega */}
          <Route path="/admin/solicitudes" element={<Navigate to="/admin/vehiculos" replace />} />
          <Route path="/admin/solicitudes/:id" element={solo([ADMIN], <SolicitudDetail />)} />

          <Route path="/admin/vehiculos" element={solo([ADMIN], <VehiculosList />)} />
          <Route path="/admin/vehiculos/:id" element={solo([ADMIN], <VehiculoDetail />)} />

          <Route path="/admin/usuarios" element={solo([ADMIN], <UsuariosList />)} />
          <Route path="/admin/usuarios/:id" element={solo([ADMIN], <UsuarioDetail />)} />

          <Route path="/admin/mi-cuenta" element={solo([ADMIN], <MiCuenta />)} />
          <Route path="/admin/ayuda" element={solo([ADMIN], <Ayuda />)} />

          <Route path="/admin/reportes" element={solo([ADMIN], <Reportes />)} />
          {/* Pasaron al superusuario (/sistema/...) */}
          <Route path="/admin/coordinacion" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/logos" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/configuracion" element={<Navigate to="/admin" replace />} />

          <Route path="/admin/foraneo" element={deModulo("foraneo", [ADMIN], <OrdenesForaneas />)} />
          <Route path="/admin/foraneo/:id" element={solo([ADMIN], <OrdenForanea />)} />

          <Route path="/admin/solicitudes-areas" element={solo([ADMIN], <PeticionesAreas />)} />
          <Route path="/admin/ordenes-compra" element={solo([ADMIN], <OrdenesCompra />)} />
          <Route path="/admin/historial" element={solo([ADMIN], <HistorialServicios />)} />

          <Route path="/admin/*" element={solo([ADMIN], <EnConstruccion />)} />

          {/* ══════════ MECÁNICO ══════════ */}
          <Route path="/mecanico" element={solo([MECANICO], <MecanicoDashboard />)} />

          {/* El mecánico ya no tiene catálogo de vehículos: trabaja desde Solicitudes */}
          <Route path="/mecanico/vehiculos/*" element={<Navigate to="/mecanico/solicitudes-areas" replace />} />

          <Route
            path="/mecanico/reparaciones"
            element={solo([MECANICO], (
              <SolicitudesList titulo="Mis reparaciones" subtitulo="Vehículos que tienes asignados" />
            ))}
          />
          {/* El ingreso a taller solo se abre desde una solicitud: /nueva?peticion=ID */}
          {/* El servicio se abre al atender la solicitud en Solicitudes; el ingreso es su paso 2 */}
          <Route path="/mecanico/reparaciones/nueva" element={<Navigate to="/mecanico/solicitudes-areas" replace />} />
          <Route path="/mecanico/reparaciones/:id/ingreso" element={solo([MECANICO], <FormatoIngreso />)} />
          <Route path="/mecanico/reparaciones/:id" element={solo([MECANICO], <SolicitudDetail />)} />
          {/* Operación interna: registro escrito sin solicitud del área (nuevo o para completarlo) */}
          <Route path="/mecanico/registro-directo" element={solo([MECANICO], <RegistroDirecto />)} />
          <Route path="/mecanico/registro-directo/:id" element={solo([MECANICO], <RegistroDirecto />)} />
          <Route path="/mecanico/evidencia" element={deModulo("evidencia", [MECANICO], <EvidenciaFotografica />)} />
          <Route path="/mecanico/foraneo" element={deModulo("foraneo", [MECANICO], <OrdenesForaneas />)} />
          <Route path="/mecanico/foraneo/:id" element={solo([MECANICO], <OrdenForanea />)} />
          <Route path="/mecanico/solicitudes-areas" element={solo([MECANICO], <PeticionesAreas />)} />
          <Route path="/mecanico/herramientas" element={deModulo("herramientas", [MECANICO], <PrestamoHerramientas />)} />
          <Route path="/mecanico/almacen" element={deModulo("almacen", [MECANICO], <Almacen />)} />
          <Route path="/mecanico/historial" element={solo([MECANICO], <HistorialServicios />)} />
          <Route path="/mecanico/mi-cuenta" element={solo([MECANICO], <MiCuenta />)} />
          <Route path="/mecanico/ayuda" element={solo([MECANICO], <Ayuda />)} />
          <Route path="/mecanico/*" element={<Navigate to="/mecanico" replace />} />

          {/* ══════════ ÁREA ══════════ */}
          <Route path="/area" element={solo([AREA], <NuevaSolicitud />)} />
          <Route path="/area/seguimiento" element={solo([AREA], <Seguimiento />)} />
          <Route path="/area/mi-cuenta" element={solo([AREA], <MiCuenta />)} />
          <Route path="/area/ayuda" element={solo([AREA], <Ayuda />)} />
          <Route path="/area/*" element={<Navigate to="/area" replace />} />

          {/* ══════════ REDIRECCIONES ══════════ */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </ProtegerPantallas>
      </BrowserRouter>
    </AuthProvider>
  );
}
