// src/pages/Inicio.jsx
// PÁGINA DE INICIO (pública). Solo explica cómo pedir servicio: no muestra
// áreas, vehículos ni solicitudes reales. Cada área entra con su propia cuenta
// (la crea el administrador) y solo ve lo de su área. Qué se muestra y sus
// textos los decide el superusuario (Configuración del sistema › Página de inicio).
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Search, ArrowRight, Building2, Info } from "lucide-react";
import { MarcaAgua } from "../components/ui";
import EncabezadoPublico from "../components/publico/EncabezadoPublico";
import PiePublico from "../components/publico/PiePublico";
import ConsultaFolio from "../components/publico/ConsultaFolio";
import { useTextos } from "../utils/textos";
import { useModulos } from "../utils/modulos";
import { textoInicio, useInicio } from "../utils/inicio";
import { ICONOS, INICIO_ORIGINAL } from "../config/inicio";

// Columnas en pantalla grande según cuántos pasos haya (de 1 a 4 por renglón)
const COLUMNAS = ["", "lg:grid-cols-1 max-w-md mx-auto", "lg:grid-cols-2", "lg:grid-cols-3", "lg:grid-cols-4"];

export default function Inicio() {
  const tx = useTextos();
  const modulos = useModulos();
  const { portada, como_funciona: cf } = useInicio();
  const t = (texto) => textoInicio(texto, tx);
  const conConsulta = modulos.consulta_folio !== false && portada.boton_consultar;
  const navigate = useNavigate();
  const [consultando, setConsultando] = useState(false);
  const { hash } = useLocation();

  // El enlace «Cómo funciona» puede venir de otra página (/#como-funciona)
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="min-h-screen flex flex-col bg-white font-sans text-slate-800">
      <EncabezadoPublico />

      {/* ══════════ PORTADA ══════════ */}
      {/* Contenido principal (región que usan los lectores de pantalla para saltar al contenido) */}
      <main>
      <section id="inicio" className="relative overflow-hidden text-white isolate">
        {/* Fondo: guinda sólido con sombreado suave y el logotipo municipal como
            marca de agua (mismo estilo que el panel guinda del login) */}
        <div className="absolute inset-0 -z-10 bg-institucional" />
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(120% 100% at 50% 0%, rgba(255,255,255,0.06) 0%, rgba(0,0,0,0.42) 100%)",
          }}
        />
        {portada.marca_agua && (
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
            <MarcaAgua className="bg-white opacity-[0.07] h-[115%] -right-24 -bottom-16 rotate-[-8deg]
                                  sm:h-[130%] sm:right-[4%]" />
          </div>
        )}

        <div className="max-w-4xl mx-auto px-5 sm:px-6 lg:px-8 pt-28 pb-14 sm:pt-40 sm:pb-24 text-center">
          <div className="animate-fade-up">
            {portada.insignia && portada.texto_insignia && (
              <p className="mb-5 sm:mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10
                            px-3 sm:px-3.5 py-1.5 text-xs font-semibold tracking-wide">
                {portada.iconos && <Building2 size={14} className="text-white/80" />}
                {t(portada.texto_insignia)}
              </p>
            )}

            {portada.titulo && (
              <>
                <h1 className="text-[2.1rem] sm:text-5xl font-bold leading-[1.08] tracking-tight text-balance">
                  {t(portada.titulo)}
                </h1>
                <div className="mx-auto mt-5 sm:mt-6 h-1 w-14 sm:w-16 rounded-full bg-white/70" />
              </>
            )}

            {portada.subtitulo && (
              <p className="mt-5 sm:mt-6 text-base sm:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed text-pretty">
                {t(portada.subtitulo)}
              </p>
            )}
            {portada.nota && (
              <p className="mt-3 text-[13px] sm:text-sm text-white/70 text-pretty">{t(portada.nota)}</p>
            )}

            {/* Ingresar (principal) y, para quien no tiene cuenta, consultar un folio */}
            {(portada.boton_ingresar || conConsulta) && (
            <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3">
              {portada.boton_ingresar && (
              <button
                onClick={() => navigate("/login")}
                className="group w-full max-w-xs sm:w-auto sm:max-w-none inline-flex items-center justify-center gap-2
                           px-7 py-3.5 rounded-lg bg-white text-institucional font-bold text-base shadow-md
                           hover:bg-slate-50 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 transition"
              >
                {portada.texto_ingresar || INICIO_ORIGINAL.portada.texto_ingresar}
                {portada.iconos && <ArrowRight size={19} className="group-hover:translate-x-1 transition" />}
              </button>
              )}
              {conConsulta && (
              <button
                type="button"
                onClick={() => setConsultando(true)}
                className="w-full max-w-xs sm:w-auto sm:max-w-none inline-flex items-center justify-center gap-2
                           px-7 py-3.5 rounded-lg border-2 border-white/70 text-white font-bold text-base
                           hover:bg-white/10 active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 transition"
              >
                {portada.iconos && <Search size={19} aria-hidden />}
                {portada.texto_consultar || INICIO_ORIGINAL.portada.texto_consultar}
              </button>
              )}
            </div>
            )}
          </div>
        </div>
      </section>

      {/* ══════════ CÓMO FUNCIONA ══════════ */}
      {cf.mostrar && (
      <section id="como-funciona" className="scroll-mt-24 py-14 sm:py-24 bg-fondo">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          {(cf.titulo || cf.subtitulo) && (
            <div className="mb-9 sm:mb-14 text-center max-w-2xl mx-auto">
              {cf.titulo && (
                <h2 className="text-[1.7rem] sm:text-4xl font-bold leading-tight tracking-tight text-slate-900 text-balance">
                  {t(cf.titulo)}
                </h2>
              )}
              {cf.subtitulo && (
                <p className="mt-3 sm:mt-4 text-[15px] sm:text-lg text-slate-600">{t(cf.subtitulo)}</p>
              )}
            </div>
          )}

          <ol className={`grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 ${COLUMNAS[Math.min(cf.pasos.length, 4)]}`}>
            {cf.pasos.map((p, i) => {
              const { Icono } = ICONOS[p.icono] || ICONOS.info;
              return (
                <li key={i} className="bg-white rounded-lg border border-slate-200 p-5 sm:p-6">
                  {(cf.iconos || cf.numeros) && (
                    <div className="mb-5 flex items-center justify-between">
                      {cf.iconos ? (
                        <span className="w-12 h-12 rounded-lg flex items-center justify-center bg-institucional/10 text-institucional">
                          <Icono size={22} />
                        </span>
                      ) : <span />}
                      {cf.numeros && (
                        <span className="text-sm font-semibold text-slate-500 tabular-nums">Paso {i + 1}</span>
                      )}
                    </div>
                  )}
                  <h3 className="text-base font-semibold text-slate-900">{t(p.titulo)}</h3>
                  {p.texto && <p className="mt-2 text-sm text-slate-500 leading-relaxed">{t(p.texto)}</p>}
                </li>
              );
            })}
          </ol>

          {cf.nota && cf.texto_nota && (
            <p className="mt-8 sm:mt-10 mx-auto max-w-2xl flex items-start sm:items-center sm:justify-center gap-2.5
                          rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 text-pretty">
              {cf.icono_nota && <Info size={18} className="shrink-0 text-institucional" />}
              {t(cf.texto_nota)}
            </p>
          )}
        </div>
      </section>
      )}

      </main>

      <PiePublico />
      {consultando && <ConsultaFolio onClose={() => setConsultando(false)} />}
    </div>
  );
}
