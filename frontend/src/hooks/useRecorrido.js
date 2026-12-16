// src/hooks/useRecorrido.js
// Recorrido guiado con Driver.js. Arranca solo la primera vez que el usuario
// entra a una pantalla que tiene recorrido (se recuerda en este navegador) y se
// puede repetir con iniciar().
import { useCallback, useEffect, useRef } from "react";
import { driver } from "driver.js";
import "driver.js/dist/driver.css";
import { useAuth } from "../context/AuthContext";
import { INICIO, claveDePantalla, recorridoDePantalla, recorridoGeneral } from "../config/recorridos";
import { conTextos } from "../utils/textos";

// Espera a que la pantalla cargue sus datos antes de arrancar solo
const REVISAR_MS = 400;
const ESPERA_MAX_MS = 8000;

// Solo los elementos que se ven en pantalla (el menú lateral se oculta en celular)
function visible(selector) {
  const el = document.querySelector(selector);
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth;
}

export function useRecorrido(pathname, menu, secundario) {
  const { user, role } = useAuth();
  const activo = useRef(null);

  const pasosDe = useCallback(
    (forzar) => {
      const pantalla = recorridoDePantalla(pathname);
      if (INICIO.includes(pathname)) return [...recorridoGeneral(role, menu, secundario), ...pantalla];
      // Con el botón, una pantalla sin recorrido propio muestra el general
      if (forzar && !pantalla.length) return recorridoGeneral(role, menu, secundario);
      return pantalla;
    },
    [pathname, role, menu, secundario]
  );

  const iniciar = useCallback(
    (forzar = true) => {
      const pasos = pasosDe(forzar).filter((p) => !p.el || visible(p.el));
      if (!pasos.length) return false;
      activo.current?.destroy();
      const reducir = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const d = driver({
        steps: pasos.map((p) => ({
          element: p.el,
          popover: { title: conTextos(p.titulo), description: conTextos(p.texto) },
        })),
        animate: !reducir,
        smoothScroll: !reducir,
        showProgress: pasos.length > 1,
        progressText: "{{current}} de {{total}}",
        nextBtnText: "Siguiente",
        prevBtnText: "Anterior",
        doneBtnText: "Entendido",
        allowClose: true,
        overlayOpacity: 0.55,
        stagePadding: 6,
        stageRadius: 10,
        popoverClass: "recorrido",
      });
      activo.current = d;
      d.drive();
      return true;
    },
    [pasosDe]
  );

  // Primera visita a la pantalla: arranca solo cuando ya cargó la mayor parte
  // de lo que se va a señalar (o al agotar la espera, con lo que haya)
  useEffect(() => {
    const pasos = pasosDe(false);
    if (!user || !pasos.length) return undefined;
    const clave = `recorrido:v1:${user.id ?? user.username}:${claveDePantalla(pathname)}`;
    if (localStorage.getItem(clave)) return undefined;
    const conElemento = pasos.filter((p) => p.el);
    const inicio = Date.now();
    const timer = setInterval(() => {
      const listos = conElemento.filter((p) => visible(p.el)).length;
      const agotado = Date.now() - inicio > ESPERA_MAX_MS;
      if (listos * 2 < conElemento.length && !agotado) return;
      clearInterval(timer);
      if (iniciar(false)) localStorage.setItem(clave, "1");
    }, REVISAR_MS);
    return () => clearInterval(timer);
  }, [user, pathname, pasosDe, iniciar]);

  // Al salir de la pantalla se cierra el recorrido
  useEffect(() => () => activo.current?.destroy(), []);

  return iniciar;
}
