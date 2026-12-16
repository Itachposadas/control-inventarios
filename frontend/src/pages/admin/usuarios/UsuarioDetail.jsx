// src/pages/admin/usuarios/UsuarioDetail.jsx
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import DashboardLayout from "../../../layouts/DashboardLayout";
import { menusForRole } from "../../../config/menus";
import { useAuth } from "../../../context/AuthContext";
import { ROLES } from "../../../config/roles";
import UsuarioModal from "../../../components/usuarios/UsuarioModal";
import CambiarPasswordModal from "../../../components/usuarios/CambiarPasswordModal";
import { usuariosApi } from "../../../api/usuarios";
import {
  Users, ArrowLeft, Mail, User as UserIcon, Shield, ShieldCheck, Package, Wrench, Building2,
  Calendar, CheckCircle2, XCircle, Loader2, Pencil, Lock, KeyRound, Unlock,
} from "lucide-react";

import { Boton, Alerta } from "../../../components/ui";
const ROLE_CONFIG = {
  admin:    { label: "Administrador", color: "bg-institucional/10 text-institucional", icon: <Shield size={16} /> },
  // Rol retirado; solo para mostrar cuentas antiguas
  almacen:  { label: "Almacén (sin acceso)", color: "bg-slate-100 text-slate-600", icon: <Package size={16} /> },
  mecanico: { label: "Coordinación",     color: "bg-emerald-100 text-emerald-700", icon: <Wrench size={16} /> },
  area:     { label: "Área",          color: "bg-sky-100 text-sky-700",         icon: <Building2 size={16} /> },
  superusuario: { label: "Superusuario", color: "bg-slate-200 text-slate-800", icon: <ShieldCheck size={16} /> },
};

export default function UsuarioDetail() {
  const { role, user } = useAuth();
  const { menu, secondaryMenu } = menusForRole(role);
  // El superusuario entra por /sistema/usuarios; el admin por /admin/usuarios
  const base = role === ROLES.SUPERUSUARIO ? "/sistema" : "/admin";
  const { id } = useParams();
  const navigate = useNavigate();
  const [usuario, setUsuario] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [cambiarPassword, setCambiarPassword] = useState(false);
  const [aviso, setAviso] = useState("");
  const [desbloqueando, setDesbloqueando] = useState(false);

  useEffect(() => {
    usuariosApi
      .obtener(id)
      .then(setUsuario)
      .catch(() => setError("No se pudo cargar el usuario"))
      .finally(() => setLoading(false));
  }, [id]);

  const desbloquear = async () => {
    setDesbloqueando(true);
    try {
      setUsuario(await usuariosApi.editar(id, { desbloquear: true }));
    } catch (e) {
      setError(e.message || "No se pudo desbloquear la cuenta");
    } finally {
      setDesbloqueando(false);
    }
  };

  const handleSave = async (payload) => {
    await usuariosApi.editar(id, payload);
    const actualizado = await usuariosApi.obtener(id);
    setUsuario(actualizado);
  };

  if (loading) {
    return (
      <DashboardLayout menu={menu} secondaryMenu={secondaryMenu} title="Usuario">
        <div className="flex items-center justify-center py-20 text-slate-500">
          <Loader2 size={28} className="animate-spin" />
          <span className="ml-3 text-sm">Cargando usuario...</span>
        </div>
      </DashboardLayout>
    );
  }

  if (error || !usuario) {
    return (
      <DashboardLayout menu={menu} secondaryMenu={secondaryMenu} title="Usuario">
        <div className="tarjeta p-12 text-center">
          <Users size={48} className="mx-auto text-slate-300" />
          <p className="mt-4 text-sm font-medium text-slate-700">
            {error || "Usuario no encontrado"}
          </p>
          <button
            onClick={() => navigate(`${base}/usuarios`)}
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium
                       text-institucional hover:underline"
          >
            <ArrowLeft size={14} />
            Volver a la lista
          </button>
        </div>
      </DashboardLayout>
    );
  }

  const cfg = ROLE_CONFIG[usuario.role] || ROLE_CONFIG.mecanico;
  const inicial = usuario.username.charAt(0).toUpperCase();
  const fechaAlta = usuario.created_at
    ? new Date(usuario.created_at).toLocaleDateString("es-MX", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      })
    : "—";

  return (
    <DashboardLayout
      menu={menu}
      secondaryMenu={secondaryMenu}
      title="Detalle del usuario"
      subtitle={usuario.username}
    >
      <button
        onClick={() => navigate(`${base}/usuarios`)}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium
                   text-slate-600 hover:text-institucional transition"
      >
        <ArrowLeft size={16} />
        Volver a la lista
      </button>

      {aviso && (
        <Alerta tipo="exito" className="mb-4" icono={<CheckCircle2 size={16} />}>
          {aviso}
        </Alerta>
      )}

      {usuario.bloqueado_hasta && (
        <Alerta tipo="aviso" className="mb-4" icono={<Lock size={16} />}>
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between w-full">
            <span>
              <span className="font-semibold">Cuenta bloqueada</span> por varios intentos fallidos de inicio de sesión,
              hasta las {new Date(usuario.bloqueado_hasta + "Z").toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" })}.
            </span>
            <Boton
              tamano="sm"
              variante="contorno"
              onClick={desbloquear}
              disabled={desbloqueando}
              icono={desbloqueando ? <Loader2 size={14} className="animate-spin" /> : <Unlock size={14} />}
              className="shrink-0 self-start sm:self-auto bg-white"
            >
              Desbloquear
            </Boton>
          </div>
        </Alerta>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div data-tour="perfil" className="lg:col-span-1">
          <div className="tarjeta p-6 text-center">
            <div className="w-20 h-20 mx-auto rounded-full bg-institucional
                            flex items-center justify-center
                            text-white text-3xl font-semibold">
              {inicial}
            </div>
            <h2 className="mt-4 text-xl font-semibold text-slate-800">
              {usuario.username}
            </h2>
            {usuario.nombre_completo && (
              <p className="mt-1 text-sm text-slate-500">
                {usuario.nombre_completo}
              </p>
            )}
            <span className={`mt-3 inline-flex items-center gap-1.5 px-3 py-1
                              rounded-full text-xs font-medium ${cfg.color}`}>
              {cfg.icon}
              {usuario.rol_nombre || cfg.label}
            </span>
            {usuario.area && <p className="mt-2 text-sm font-medium text-slate-600">{usuario.area}</p>}
          </div>
        </div>

        <div data-tour="datos" className="lg:col-span-2">
          <div className="tarjeta overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Información de la cuenta
              </h2>
              <div className="flex gap-2">
                {/* La propia contraseña se cambia en "Mi cuenta" */}
                {usuario.id !== user?.id && (
                  <Boton
                    tamano="sm"
                    variante="secundario"
                    data-tour="cambiar-password"
                    onClick={() => { setAviso(""); setCambiarPassword(true); }}
                    icono={<KeyRound size={12} />}
                  >
                    Cambiar contraseña
                  </Boton>
                )}
                <Boton tamano="sm" onClick={() => setModalOpen(true)} icono={<Pencil size={12} />}>
                  Editar
                </Boton>
              </div>
            </div>
            <ul className="divide-y divide-slate-100">
              <InfoRow icon={<UserIcon size={16} />} label="Usuario" value={usuario.username} />
              <InfoRow icon={<Mail size={16} />} label="Email" value={usuario.email || "Sin correo"} />
              <InfoRow icon={cfg.icon} label="Rol" value={usuario.rol_nombre || cfg.label} />
              <InfoRow
                icon={usuario.activo ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                label="Estado"
                value={usuario.activo ? "Activo" : "Inactivo"}
                valueClass={usuario.activo ? "text-emerald-700" : "text-red-600"}
              />
              <InfoRow
                icon={<KeyRound size={16} />}
                label="Contraseña"
                value={usuario.debe_cambiar_password ? "Temporal: debe cambiarla al entrar" : "Personal"}
                valueClass={usuario.debe_cambiar_password ? "text-amber-900" : ""}
              />
              <InfoRow icon={<Calendar size={16} />} label="Fecha de alta" value={fechaAlta} />
            </ul>
          </div>
        </div>
      </div>

      {cambiarPassword && (
        <CambiarPasswordModal
          usuario={usuario}
          onClose={() => setCambiarPassword(false)}
          onGuardado={async () => {
            setUsuario(await usuariosApi.obtener(id));
            setAviso(`Contraseña cambiada. Entrégala a ${usuario.nombre_completo || usuario.username}: al entrar tendrá que poner una propia.`);
          }}
        />
      )}

      {/* Modal de edición */}
      <UsuarioModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={handleSave}
        usuario={usuario}
      />
    </DashboardLayout>
  );
}

function InfoRow({ icon, label, value, valueClass = "" }) {
  return (
    <li className="px-5 py-3 flex items-center gap-3">
      <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center
                       text-slate-500 shrink-0">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-slate-500 font-semibold">
          {label}
        </p>
        <p className={`mt-0.5 text-sm text-slate-800 ${valueClass}`}>{value}</p>
      </div>
    </li>
  );
}