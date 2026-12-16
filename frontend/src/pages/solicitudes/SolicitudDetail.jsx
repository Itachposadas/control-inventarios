// src/pages/solicitudes/SolicitudDetail.jsx
// Servicio del taller, paso por paso:
//   1. Diagnóstico (fallas, acciones a realizar, refacciones a utilizar)
//   2. Formato de ingreso a taller
//   3. Orden de compra (solo si hay refacciones; la atiende administración)
//   4. Evidencia fotográfica
//   5. Formato de entrega (con esto queda entregado)
// El admin reasigna el mecánico, corrige el costo y puede regresar un paso.
import { useEffect, useMemo, useRef, useState } from "react";
import { useAutoActualizar } from "../../hooks/useAutoActualizar";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import DashboardLayout from "../../layouts/DashboardLayout";
import ConfirmModal from "../../components/ConfirmModal";
import DatosVehiculo from "../../components/solicitudes/DatosVehiculo";
import FotosEvidencia from "../../components/solicitudes/FotosEvidencia";
import { EstadoBadge, PrioridadBadge } from "../../components/solicitudes/Badges";
import PasoDiagnostico, { BotonFormato } from "../../components/servicio/PasoDiagnostico";
import PasoOrdenCompra from "../../components/servicio/PasoOrdenCompra";
import PasoEntrega from "../../components/servicio/PasoEntrega";
import PasoIngreso from "../../components/servicio/PasoIngreso";
import { nombreVehiculo as nombreUnidad } from "../../utils/vehiculo";
import MaterialAlmacen from "../../components/servicio/MaterialAlmacen";
import RegistroDirectoVista from "../../components/servicio/RegistroDirectoVista";
import { TallerForaneo, Avance, Administracion, Bitacora } from "../../components/servicio/ColumnaServicio";
import { descargarSolicitudPdf } from "../../utils/pdfs";
import { peticionesApi } from "../../api/peticiones";
import { Section, Field, inputClass, Boton, Alerta } from "../../components/ui";
import { solicitudesApi } from "../../api/solicitudes";
import { usuariosApi } from "../../api/usuarios";
import { useAuth } from "../../context/AuthContext";
import { menusForRole } from "../../config/menus";
import { ROLES } from "../../config/roles";
import {
  ESTADOS, SOLICITUDES_BASE, formatFecha, pasoSiguiente,
} from "../../config/solicitudes";
import {
  ArrowLeft, ArrowDown, Loader2, CarFront, Trash2, Save, Camera,
  Stethoscope, ClipboardList, ShoppingCart, FileCheck2,
} from "lucide-react";
import { useModulos } from "../../utils/modulos";
import { prioridades, tipoLabel, tipos } from "../../utils/catalogos";

const FOTOS_REQUERIDAS = ["llegada", "reparacion", "final"];
// "¿Qué sigue?" cuando el formulario del paso ya está a la vista
const INDICACION_ABAJO = {
  diagnostico: "Llena el diagnóstico abajo",
  orden: "Llena la orden de compra abajo",
  entrega: "Llena el formato de entrega abajo",
};

// true mientras el elemento de "ref" se ve en pantalla (al menos una parte útil)
function useEnPantalla(ref, activo) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!activo || !el || typeof IntersectionObserver === "undefined") return undefined;
    const obs = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.15 });
    obs.observe(el); // avisa de inmediato el estado actual y luego cada cambio
    return () => obs.disconnect();
  }, [ref, activo]);
  return activo && visible;
}
const NOMBRE_FOTO = { llegada: "de llegada", reparacion: "de la reparación", final: "final" };

function formDesdeSolicitud(s) {
  return {
    tipo: s.tipo,
    prioridad: s.prioridad,
    costo: s.costo ?? "",
    mecanico_id: s.mecanico?.id ?? "",
  };
}

// Mismo criterio que el backend para "regresar un paso"
function pasoAnterior(s) {
  if (s.modalidad === "directa") return { entregada: "reparacion", reparacion: "diagnostico" }[s.estado] || null;
  if (s.estado === "reparacion") return s.orden_compra ? "compra" : "ingreso";
  if (s.estado === "compra") return "ingreso";
  if (s.estado === "ingreso") return "diagnostico";
  if (s.estado === "entregada") return "reparacion";
  return null;
}

export default function SolicitudDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, role } = useAuth();
  // Módulos apagados por el superusuario: no se registra nada nuevo en ellos
  const modulos = useModulos();
  const conAlmacen = modulos.almacen !== false;
  const conFotos = modulos.evidencia !== false;
  const conForaneo = modulos.foraneo !== false;
  const { menu, secondaryMenu } = menusForRole(role);
  const basePath = SOLICITUDES_BASE[role];
  const esAdmin = role === ROLES.ADMIN;
  const esMecanico = role === ROLES.MECANICO;

  const [s, setS] = useState(null);
  const [form, setForm] = useState(null);
  const [mecanicos, setMecanicos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [aviso, setAviso] = useState("");
  const [saving, setSaving] = useState(false);
  const [nota, setNota] = useState("");
  const [deleteModal, setDeleteModal] = useState({ open: false, loading: false });
  const refs = { diagnostico: useRef(null), orden: useRef(null), entrega: useRef(null) };

  const cargar = (data) => {
    setS(data);
    setForm(formDesdeSolicitud(data));
  };

  useEffect(() => {
    setLoading(true);
    solicitudesApi
      .obtener(id)
      .then(cargar)
      .catch((e) => setLoadError(e.message || "No se pudo cargar el servicio"))
      .finally(() => setLoading(false));
  }, [id]);

  // Viene de Evidencia fotográfica con las 3 fotos: abre el formato de entrega
  const irAEntrega = searchParams.get("paso") === "entrega";
  useEffect(() => {
    if (!irAEntrega || !s) return;
    const t = setTimeout(() => {
      const el = refs.entrega.current;
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
      el?.querySelector("textarea")?.focus({ preventScroll: true });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [irAEntrega, s?.id]);

  // ¿El formulario del paso actual (diagnóstico, orden o entrega) ya se ve en pantalla?
  const accionActual = s ? pasoSiguiente(s).accion : null;
  const formularioVisible = useEnPantalla(refs[{ orden: "orden", entrega: "entrega" }[accionActual] || "diagnostico"],
    !!s && ["diagnostico", "orden", "entrega"].includes(accionActual));

  useEffect(() => {
    if (esAdmin) {
      usuariosApi.listar({ role: "mecanico", activo: "true" }).then(setMecanicos).catch(() => {});
    }
  }, [esAdmin]);

  const dirty = useMemo(
    () => s && form && JSON.stringify(form) !== JSON.stringify(formDesdeSolicitud(s)),
    [s, form]
  );

  // Avances de otros usuarios (p. ej. la orden de compra atendida) aparecen solos.
  // Se pausa mientras hay cambios sin guardar o se está guardando, para no
  // borrar lo que el usuario está escribiendo.
  const ocupado = !!dirty || saving || !!nota;
  const ocupadoRef = useRef(ocupado);
  useEffect(() => {
    ocupadoRef.current = ocupado;
  }, [ocupado]);
  useAutoActualizar(
    () =>
      solicitudesApi
        .obtener(id)
        // Si empezó a escribir mientras llegaba la respuesta, no se toca el formulario
        .then((data) => !ocupadoRef.current && cargar(data))
        .catch(() => {}),
    { activo: !!s && !ocupado }
  );

  if (loading || loadError || !s || !form) {
    return (
      <DashboardLayout menu={menu} secondaryMenu={secondaryMenu} title="Servicio">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-500">
            <Loader2 size={28} className="animate-spin" />
            <span className="ml-3 text-sm">Cargando servicio...</span>
          </div>
        ) : (
          <div className="tarjeta p-12 text-center">
            <p className="text-sm font-medium text-slate-700">{loadError || "Servicio no encontrado"}</p>
            <button onClick={() => navigate(basePath)} className="mt-4 text-sm font-medium text-institucional hover:underline">
              Volver a la lista
            </button>
          </div>
        )}
      </DashboardLayout>
    );
  }

  // ─── Permisos y paso actual ───
  const esSuya = s.mecanico?.id === user?.id;
  const entregada = s.estado === "entregada";
  const puedeLlenar = esMecanico && esSuya && !entregada;
  const puedeEditar = puedeLlenar || esAdmin;
  const idx = ESTADOS.findIndex((e) => e.value === s.estado);
  const despuesDe = (estado) => idx > ESTADOS.findIndex((e) => e.value === estado);
  const anterior = esAdmin ? pasoAnterior(s) : null;
  const paso = pasoSiguiente(s);
  const fotosCompletas = !conFotos || FOTOS_REQUERIDAS.every((t) => s.fotos?.[t]);
  const sinCompra = s.refacciones.length === 0 && !s.orden_compra;
  const nombreVehiculo = nombreUnidad(s.vehiculo);

  const volver = () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate(esAdmin ? `/admin/vehiculos/${s.vehiculo?.id}` : basePath);
  };

  const irAlPaso = () => {
    if (paso.accion === "ingreso") return navigate(`/mecanico/reparaciones/${s.id}/ingreso`);
    if (paso.accion === "foto") return navigate(`/mecanico/evidencia?servicio=${s.id}`);
    const destino = { diagnostico: refs.diagnostico, orden: refs.orden, entrega: refs.entrega }[paso.accion];
    destino?.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const ETIQUETA_ACCION = {
    diagnostico: { texto: "Hacer diagnóstico", icono: <Stethoscope size={20} /> },
    ingreso: { texto: "Llenar formato de ingreso", icono: <ClipboardList size={20} /> },
    orden: { texto: "Llenar orden de compra", icono: <ShoppingCart size={20} /> },
    foto: { texto: `Tomar foto ${NOMBRE_FOTO[paso.foto] || ""}`, icono: <Camera size={20} /> },
    entrega: { texto: "Llenar formato de entrega", icono: <FileCheck2 size={20} /> },
  };

  const set = (campo) => (valor) => setForm((f) => ({ ...f, [campo]: valor }));

  const handleGuardar = async () => {
    setError("");
    setAviso("");
    setSaving(true);
    try {
      const payload = esAdmin
        ? { costo: form.costo, mecanico_id: form.mecanico_id }
        : { tipo: form.tipo, prioridad: form.prioridad };
      cargar(await solicitudesApi.editar(s.id, payload));
      setAviso("Cambios guardados");
    } catch (e) {
      setError(e.message || "Error al guardar");
    } finally {
      setSaving(false);
    }
  };

  // Registro directo: administración lo reabre si se cerró por error
  const reabrir = async (motivo) => {
    setError("");
    setSaving(true);
    try {
      cargar(await solicitudesApi.cambiarEstado(s.id, "reparacion", motivo));
    } catch (e) {
      setError(e.message || "No se pudo reabrir el registro");
    } finally {
      setSaving(false);
    }
  };

  const regresar = async () => {
    setError("");
    setAviso("");
    setSaving(true);
    try {
      cargar(await solicitudesApi.cambiarEstado(s.id, anterior, nota));
      setNota("");
    } catch (e) {
      setError(e.message || "No se pudo regresar el paso");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleteModal({ open: true, loading: true });
    try {
      await solicitudesApi.eliminar(s.id);
      navigate(`/admin/vehiculos/${s.vehiculo?.id}`, { replace: true });
    } catch (e) {
      setError(e.message || "Error al eliminar");
      setDeleteModal({ open: false, loading: false });
    }
  };

  // Al terminar un paso: se actualiza y, si toca el formato de ingreso, se abre
  const pasoGuardado = (actualizada) => {
    cargar(actualizada);
    setAviso("");
    if (actualizada.estado === "ingreso") navigate(`/mecanico/reparaciones/${actualizada.id}/ingreso`);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <DashboardLayout
      menu={menu}
      secondaryMenu={secondaryMenu}
      title={`Servicio ${s.folio}`}
      subtitle={`${nombreVehiculo} · ${tipoLabel(s.tipo)} · Recibido ${formatFecha(s.fecha_ingreso)}`}
    >
      <button
        onClick={volver}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-institucional transition"
      >
        <ArrowLeft size={16} />
        Volver
      </button>

      {/* Encabezado */}
      <div data-tour="encabezado" className="tarjeta p-5 mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-institucional/10 flex items-center justify-center text-institucional shrink-0">
            <CarFront size={28} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-semibold text-slate-800">{nombreVehiculo}</h2>
              <EstadoBadge estado={s.estado} modalidad={s.modalidad} />
              {s.modalidad === "directa" ? (
                <span className="text-xs font-semibold text-slate-600">Registro directo</span>
              ) : (
                <PrioridadBadge prioridad={s.prioridad} />
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              <span className="font-mono">{s.folio}</span>
              {s.peticion && <> · Solicitud <span className="font-mono">{s.peticion.folio}</span></>}
              {" · "}Mecánico: <span className="font-medium text-slate-700">
                {s.mecanico?.nombre_completo || s.mecanico?.username || "Sin asignar"}
              </span>
            </p>
          </div>
          {/* Carta de solicitud del área */}
          {s.peticion && (
            <BotonFormato
              listo
              texto="Descargar carta"
              title="Descarga en PDF la carta de solicitud del área"
              onClick={async () => descargarSolicitudPdf(await peticionesApi.obtener(s.peticion.id))}
              onVer={async (v) => descargarSolicitudPdf(await peticionesApi.obtener(s.peticion.id), v)}
            />
          )}
          {esAdmin && (
            <Boton
              variante="peligro-contorno"
              onClick={() => setDeleteModal({ open: true, loading: false })}
              icono={<Trash2 size={15} />}
              className="self-start sm:self-center"
            >
              Eliminar
            </Boton>
          )}
        </div>
      </div>

      {s.modalidad === "directa" ? (
        <>
          {error && <Alerta className="mb-4">{error}</Alerta>}
          <RegistroDirectoVista
            s={s}
            puedeCompletar={puedeLlenar}
            esAdmin={esAdmin}
            onReabrir={reabrir}
            saving={saving}
          />
        </>
      ) : (
      <>
      {/* ¿Qué sigue? (mecánico) */}
      {esMecanico && esSuya && (
        <div
          data-tour="que-sigue"
          className={`rounded-2xl border-2 p-5 mb-5 flex flex-col sm:flex-row sm:items-center gap-4 ${
            entregada ? "border-emerald-200 bg-emerald-50" : "border-institucional/30 bg-institucional/[0.04]"
          }`}
        >
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-semibold ${entregada ? "text-emerald-700" : "text-institucional"}`}>
              {entregada ? "Listo" : "¿Qué sigue?"}
            </p>
            <p className="mt-1 text-lg font-semibold text-slate-800 leading-snug">{paso.texto}</p>
          </div>
          {/* Si el formulario del paso ya está a la vista, basta con señalarlo */}
          {puedeLlenar && paso.accion && (
            formularioVisible && INDICACION_ABAJO[paso.accion] ? (
              <p className="shrink-0 inline-flex items-center gap-1.5 text-sm font-medium text-institucional">
                <ArrowDown size={16} aria-hidden="true" />
                {INDICACION_ABAJO[paso.accion]}
              </p>
            ) : (
              <Boton tamano="lg" onClick={irAlPaso} icono={ETIQUETA_ACCION[paso.accion].icono} className="shrink-0">
                {ETIQUETA_ACCION[paso.accion].texto}
              </Boton>
            )
          )}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 pb-24">
        {/* ═════ Columna principal: los pasos en orden ═════ */}
        <div className="xl:col-span-2 space-y-5">
          <Section title="Datos del vehículo/maquinaria" subtitle="Tomados del catálogo al recibir la unidad">
            <DatosVehiculo datos={s.ingreso} nota={puedeLlenar} />
            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Tipo de servicio">
                <select value={form.tipo} onChange={(e) => set("tipo")(e.target.value)} disabled={!puedeLlenar} className={inputClass}>
                  {tipos().map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </Field>
              <Field label="Prioridad">
                <select value={form.prioridad} onChange={(e) => set("prioridad")(e.target.value)} disabled={!puedeLlenar} className={inputClass}>
                  {prioridades().map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </Field>
            </div>
          </Section>

          {/* 1. Diagnóstico */}
          <div data-tour="diagnostico" ref={refs.diagnostico} className="scroll-mt-24">
            <PasoDiagnostico s={s} editable={puedeLlenar && s.estado === "diagnostico"} onGuardado={pasoGuardado} />
          </div>

          {/* 2. Formato de ingreso */}
          <PasoIngreso
            s={s}
            puedeLlenar={puedeLlenar}
            onLlenar={() => navigate(`/mecanico/reparaciones/${s.id}/ingreso`)}
          />

          {/* 3. Orden de compra */}
          {despuesDe("ingreso") && (
            sinCompra ? (
              <Section title="3. Orden de compra">
                <p className="text-sm text-slate-500">No se requiere: el diagnóstico no tiene refacciones a utilizar.</p>
              </Section>
            ) : (
              <div ref={refs.orden} className="scroll-mt-24">
                <PasoOrdenCompra
                  s={s}
                  editable={puedeLlenar && s.estado === "compra"}
                  esAdmin={esAdmin}
                  onEnviada={(a) => { cargar(a); setAviso("Orden de compra enviada a administración"); }}
                />
              </div>
            )
          )}

          {/* Material tomado del almacén del taller (aparte de la orden de compra) */}
          {despuesDe("diagnostico") && ((puedeLlenar && conAlmacen) || s.material_almacen?.length > 0) && (
            <MaterialAlmacen
              s={s}
              editable={puedeLlenar && conAlmacen}
              onCambio={(lista) => setS((actual) => ({ ...actual, material_almacen: lista }))}
            />
          )}

          {/* 4. Evidencia fotográfica */}
          {((despuesDe("compra") && conFotos) || Object.keys(s.fotos || {}).length > 0) && (
            <FotosEvidencia
              solicitud={s}
              puedeSubir={false}
              accion={puedeLlenar && conFotos && s.estado === "reparacion" && (
                <Boton
                  tamano="sm"
                  onClick={() => navigate(`/mecanico/evidencia?servicio=${s.id}`)}
                  icono={<Camera size={14} />}
                  className="shrink-0"
                >
                  Subir fotos
                </Boton>
              )}
            />
          )}

          {/* 5. Formato de entrega */}
          {despuesDe("compra") && (
            <div ref={refs.entrega} className="scroll-mt-24">
              <PasoEntrega
                s={s}
                editable={puedeLlenar && s.estado === "reparacion"}
                fotosCompletas={fotosCompletas}
                onEntregada={(a) => { cargar(a); window.scrollTo({ top: 0, behavior: "smooth" }); }}
              />
            </div>
          )}

          {/* Taller foráneo */}
          {((puedeLlenar && conForaneo) || s.ordenes_foraneas.length > 0) && (
            <TallerForaneo s={s} puedeLlenar={puedeLlenar && conForaneo} />
          )}
        </div>

        {/* ═════ Columna lateral ═════ */}
        <div className="space-y-5">
          <Avance s={s} paso={paso} anterior={anterior} nota={nota} setNota={setNota} regresar={regresar} saving={saving} />

          {esAdmin && (
            <Administracion s={s} form={form} set={set} mecanicos={mecanicos} />
          )}

          <Bitacora s={s} />
        </div>
      </div>

      {/* Barra para guardar (tipo/prioridad del mecánico; costo/mecánico del admin) */}
      {puedeEditar && (dirty || error || aviso) && (
        <div className="fixed bottom-0 left-0 right-0 lg:left-64 z-20 bg-white/95 backdrop-blur border-t border-slate-200">
          <div className="px-4 sm:px-6 py-3 flex items-center justify-end gap-3">
            {error && <p className="text-sm text-red-600 mr-auto">{error}</p>}
            {!error && aviso && !dirty && <p className="text-sm text-emerald-700 mr-auto">{aviso}</p>}
            {!error && dirty && <p className="text-sm text-slate-500 mr-auto">Tienes cambios sin guardar</p>}
            {dirty && (
              <>
                <Boton variante="fantasma" onClick={() => { setForm(formDesdeSolicitud(s)); setError(""); }}>
                  Descartar
                </Boton>
                <Boton onClick={handleGuardar} disabled={saving} icono={<Save size={15} />}>
                  {saving ? "Guardando..." : "Guardar cambios"}
                </Boton>
              </>
            )}
          </div>
        </div>
      )}
      {!puedeEditar && error && <Alerta className="fixed bottom-4 right-4 z-20">{error}</Alerta>}
      </>
      )}

      <ConfirmModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, loading: false })}
        onConfirm={handleDelete}
        loading={deleteModal.loading}
        title="¿Eliminar servicio?"
      >
        Vas a eliminar el servicio <strong className="text-slate-700">{s.folio}</strong> con todo su
        historial. Esta acción no se puede deshacer.
      </ConfirmModal>
    </DashboardLayout>
  );
}
