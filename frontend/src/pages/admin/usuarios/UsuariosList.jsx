// src/pages/admin/usuarios/UsuariosList.jsx
import { useEffect, useState } from "react";
import { useBusquedaDiferida } from "../../../hooks/useDebounce";
import { useNavigate, useSearchParams } from "react-router-dom";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { menusForRole } from "../../../config/menus";
import { useAuth } from "../../../context/AuthContext";
import { ROLES } from "../../../config/roles";
import UsuarioModal from "../../../components/usuarios/UsuarioModal";
import ConfirmModal from "../../../components/ConfirmModal";
import CambiarPasswordModal from "../../../components/usuarios/CambiarPasswordModal";
import RestablecerPasswordsModal from "../../../components/usuarios/RestablecerPasswordsModal";
import { usuariosApi } from "../../../api/usuarios";
import {
  Users, Plus, Search, X, Eye, Pencil, Trash2, Shield, ShieldCheck, Package, Wrench, Building2,
  KeyRound, CheckCircle2, KeySquare,
} from "lucide-react";

import { Boton, Alerta, Paginacion, Acciones } from "../../../components/ui";
import Esqueleto from "../../../components/ui/Esqueleto";
import { useDatos } from "../../../hooks/useDatos";

const POR_PAGINA = 20;

const ROLE_CONFIG = {
  admin:    { label: "Administrador", color: "bg-institucional/10 text-institucional", icon: <Shield size={14} /> },
  // Rol retirado; solo para mostrar cuentas antiguas
  almacen:  { label: "Almacén (sin acceso)", color: "bg-slate-100 text-slate-600", icon: <Package size={14} /> },
  mecanico: { label: "Coordinación",     color: "bg-emerald-100 text-emerald-700", icon: <Wrench size={14} /> },
  area:     { label: "Área",          color: "bg-sky-100 text-sky-700",         icon: <Building2 size={14} /> },
  superusuario: { label: "Superusuario", color: "bg-slate-200 text-slate-800", icon: <ShieldCheck size={14} /> },
};

export default function UsuariosList() {
  const { role, user } = useAuth();
  const { menu, secondaryMenu } = menusForRole(role);
  // El superusuario entra por /sistema/usuarios; el admin por /admin/usuarios
  const base = role === ROLES.SUPERUSUARIO ? "/sistema" : "/admin";
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState({ q: "", role: "", activo: "" });
  const [pagina, setPagina] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [usuarioEditando, setUsuarioEditando] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, usuario: null, loading: false });

  // El texto espera a que se deje de escribir; rol y estado van al instante
  const consulta = useBusquedaDiferida(filters);

  const claveConsulta = `usuarios:${JSON.stringify(consulta)}`;
  const { datos, cargando: loading, error: errorCarga, recargar: cargarUsuarios } = useDatos(
    claveConsulta,
    () => usuariosApi.listar(consulta),
    { auto: false, mensajeError: "Error al cargar usuarios" }
  );
  const usuarios = datos || [];
  const [errorAccion, setError] = useState(""); // p. ej. no se pudo eliminar
  const [cambiarPassword, setCambiarPassword] = useState(null); // usuario
  const [avisoOk, setAvisoOk] = useState("");
  const [restablecer, setRestablecer] = useState(false); // solo superusuario
  const error = errorAccion || errorCarga;

  // Al cambiar los filtros se vuelve a la página 1
  const [consultaPrevia, setConsultaPrevia] = useState(claveConsulta);
  if (consultaPrevia !== claveConsulta) {
    setConsultaPrevia(claveConsulta);
    setPagina(1);
  }

  // Paginación en pantalla: la lista ya viene completa y filtrada del servidor
  const paginas = Math.max(1, Math.ceil(usuarios.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, paginas);
  const visibles = usuarios.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  const handleNuevo = () => {
    setUsuarioEditando(null);
    setModalOpen(true);
  };

  const handleEditar = (usuario) => {
    setUsuarioEditando(usuario);
    setModalOpen(true);
  };

  const handleSave = async (payload) => {
    if (usuarioEditando) {
      await usuariosApi.editar(usuarioEditando.id, payload);
    } else {
      await usuariosApi.crear(payload);
    }
    cargarUsuarios();
  };

  const handleDelete = async () => {
    if (!deleteModal.usuario) return;
    setDeleteModal((s) => ({ ...s, loading: true }));
    try {
      await usuariosApi.eliminar(deleteModal.usuario.id);
      setDeleteModal({ open: false, usuario: null, loading: false });
      cargarUsuarios();
    } catch (e) {
      // El motivo se muestra en el aviso de la página (no en un cuadro del navegador)
      setDeleteModal({ open: false, usuario: null, loading: false });
      setError(e?.response?.data?.msg || e?.message || "No se pudo eliminar el usuario");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Abrir modal si viene con ?nuevo=1
useEffect(() => {
  if (searchParams.get("nuevo") === "1") {
    setUsuarioEditando(null);
    setModalOpen(true);
    setSearchParams({}, { replace: true });
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [searchParams]);

  return (
    <DashboardLayout
      menu={menu}
      secondaryMenu={secondaryMenu}
      title="Usuarios"
      subtitle="Gestión de cuentas del sistema"
    >
      <div className="tarjeta p-4 mb-5">
        <div data-tour="filtros" className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
                placeholder="Buscar por nombre, usuario o email..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-200 bg-slate-50
                           text-sm text-slate-700 placeholder-slate-400
                           focus:outline-none focus:bg-white focus:border-institucional
                           focus:ring-2 focus:ring-institucional/15 transition"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por rol"
              value={filters.role}
              onChange={(e) => setFilters({ ...filters, role: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-slate-50
                         text-sm text-slate-700 cursor-pointer
                         focus:outline-none focus:bg-white focus:border-institucional"
            >
              <option value="">Todos los roles</option>
              <option value="admin">Administrador</option>
              <option value="mecanico">Coordinación</option>
              <option value="area">Área</option>
              {role === ROLES.SUPERUSUARIO && <option value="superusuario">Superusuario</option>}
            </select>
          </div>

          <div className="md:col-span-4 flex gap-2">
            <select
              aria-label="Filtrar por estado de la cuenta"
              value={filters.activo}
              onChange={(e) => setFilters({ ...filters, activo: e.target.value })}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50
                         text-sm text-slate-700 cursor-pointer
                         focus:outline-none focus:bg-white focus:border-institucional"
            >
              <option value="">Activas e inactivas</option>
              <option value="true">Activos</option>
              <option value="false">Inactivos</option>
            </select>

            {role === ROLES.SUPERUSUARIO && (
              <Boton
                data-tour="restablecer"
                variante="secundario"
                onClick={() => { setAvisoOk(""); setRestablecer(true); }}
                icono={<KeySquare size={16} />}
                className="shrink-0"
                title="Restablecer contraseñas"
              >
                <span className="hidden sm:inline">Restablecer contraseñas</span>
              </Boton>
            )}
            <Boton data-tour="nuevo" onClick={handleNuevo} icono={<Plus size={16} />} className="shrink-0">
              Nuevo<span className="hidden sm:inline"> usuario</span>
            </Boton>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
          <span>
            Mostrando <strong className="text-slate-700">{usuarios.length}</strong>{" "}
            {usuarios.length === 1 ? "usuario" : "usuarios"}
          </span>
          {(filters.q || filters.role || filters.activo) && (
            <button
              onClick={() => setFilters({ q: "", role: "", activo: "" })}
              className="inline-flex items-center gap-1 text-institucional hover:underline font-medium"
            >
              <X size={14} />
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {error && (
        <Alerta className="mb-4">{error}</Alerta>
      )}
      {avisoOk && (
        <Alerta tipo="exito" className="mb-4" icono={<CheckCircle2 size={16} />}>
          {avisoOk}
        </Alerta>
      )}

      {loading ? (
        <Esqueleto tipo="tabla" etiqueta="Cargando usuarios" />
      ) : usuarios.length === 0 ? (
        <div className="tarjeta p-12 text-center">
          <Users size={48} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">
            No se encontraron usuarios
          </p>
        </div>
      ) : (
        <div className="tarjeta overflow-hidden">
          <div className="overflow-x-auto">
            <table data-tour="tabla" className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs">
                  <th className="text-left font-medium px-3 sm:px-5 py-3">Usuario</th>
                  <th className="hidden 2xl:table-cell text-left font-medium px-5 py-3">Correo</th>
                  <th className="hidden md:table-cell text-left font-medium px-5 py-3">Rol</th>
                  <th className="hidden md:table-cell text-left font-medium px-5 py-3">Estado</th>
                  <th className="text-right font-medium px-3 sm:px-5 py-3">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((u) => {
                  const cfg = ROLE_CONFIG[u.role] || ROLE_CONFIG.mecanico;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50 transition">
                      <td className="px-3 sm:px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="hidden sm:flex w-9 h-9 rounded-full bg-institucional
                                          items-center justify-center
                                          text-white text-sm font-semibold shrink-0">
                            {u.username.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">
                              {u.username}
                            </p>
                            {u.nombre_completo && (
                              <p className="text-xs text-slate-500 truncate">
                                {u.nombre_completo}
                              </p>
                            )}
                            {/* Sin la columna Correo (pantallas medianas), el correo va aquí */}
                            {u.email && (
                              <p className="hidden sm:block 2xl:hidden text-xs text-slate-500 truncate">{u.email}</p>
                            )}
                            {/* En celular el rol y el estado van aquí (sus columnas se ocultan) */}
                            <p className="md:hidden mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-medium ${cfg.color}`}>
                                {cfg.icon}
                                {u.rol_nombre || cfg.label}
                              </span>
                              <span className={u.activo ? "text-emerald-700" : "text-slate-500"}>
                                {u.activo ? "Activo" : "Inactivo"}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden 2xl:table-cell px-5 py-3 text-slate-600">{u.email || <span className="text-slate-400">—</span>}</td>
                      <td className="hidden md:table-cell px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1
                                          rounded-full text-xs font-medium ${cfg.color}`}>
                          {cfg.icon}
                          {u.rol_nombre || cfg.label}
                        </span>
                        {/* El área solo si no es ya el nombre de la cuenta */}
                        {u.area && u.area !== u.nombre_completo && (
                          <p className="mt-1 text-xs text-slate-500">{u.area}</p>
                        )}
                      </td>
                      <td className="hidden md:table-cell px-5 py-3">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-medium
                          ${u.activo ? "text-emerald-700" : "text-slate-500"}`}>
                          <span className={`w-1.5 h-1.5 rounded-full
                            ${u.activo ? "bg-emerald-500" : "bg-slate-400"}`} />
                          {u.activo ? "Activo" : "Inactivo"}
                        </span>
                        {u.bloqueado_hasta && (
                          <span className="block mt-1 text-xs font-semibold text-red-700">Bloqueada</span>
                        )}
                        {!u.bloqueado_hasta && u.debe_cambiar_password && (
                          <span className="block mt-1 text-xs text-amber-900">Contraseña temporal</span>
                        )}
                      </td>
                      <td className="px-3 sm:px-5 py-3">
                        <Acciones
                          de={u.username}
                          acciones={[
                            { texto: "Ver", icono: <Eye size={16} />, onClick: () => navigate(`${base}/usuarios/${u.id}`) },
                            { texto: "Editar", icono: <Pencil size={16} />, onClick: () => handleEditar(u) },
                            // La propia contraseña se cambia en "Mi cuenta"
                            ...(u.id !== user?.id
                              ? [{
                                  texto: "Cambiar contraseña",
                                  icono: <KeyRound size={16} />,
                                  onClick: () => { setAvisoOk(""); setCambiarPassword(u); },
                                }]
                              : []),
                            {
                              texto: "Eliminar",
                              icono: <Trash2 size={16} />,
                              peligro: true,
                              onClick: () => setDeleteModal({ open: true, usuario: u, loading: false }),
                            },
                          ]}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Paginacion
            className="px-5 py-3 border-t border-slate-100"
            pagina={paginaActual}
            paginas={paginas}
            total={usuarios.length}
            porPagina={POR_PAGINA}
            onCambiar={setPagina}
          />
        </div>
      )}

      <UsuarioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        usuario={usuarioEditando}
      />

      {restablecer && (
        <RestablecerPasswordsModal onClose={() => setRestablecer(false)} onHecho={cargarUsuarios} />
      )}

      <CambiarPasswordModal
        usuario={cambiarPassword}
        onClose={() => setCambiarPassword(null)}
        onGuardado={() => {
          const u = cambiarPassword;
          setAvisoOk(`Contraseña de ${u.nombre_completo || u.username} cambiada. Entrégasela: al entrar tendrá que poner una propia.`);
          cargarUsuarios();
        }}
      />

      <ConfirmModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, usuario: null, loading: false })}
        onConfirm={handleDelete}
        loading={deleteModal.loading}
        title="¿Eliminar usuario?"
      >
        Vas a eliminar a{" "}
        <strong className="text-slate-700">{deleteModal.usuario?.username}</strong>.
        Esta acción no se puede deshacer.
      </ConfirmModal>
    </DashboardLayout>
  );
}