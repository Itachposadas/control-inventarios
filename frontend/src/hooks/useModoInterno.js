// src/hooks/useModoInterno.js
// ¿El sistema está en operación interna? (solo administración y parque vehicular
// lo usan; las áreas no pueden entrar). Se guarda una sola copia para todas las
// pantallas y se vuelve a pedir al servidor sin recargar la página:
//  - al abrir una pantalla,
//  - cada 20 s mientras la pestaña está a la vista,
//  - y en cuanto el usuario regresa a la pestaña o a la app del celular.
// Así, si administración activa o desactiva el modo, en parque vehicular el
// menú y los avisos cambian solos.
//   const modoInterno = useModoInterno(activo);   // true | false | null (aún no se sabe)
// La pantalla de Configuración avisa el cambio al instante con fijarModoInterno().
import { useEffect, useSyncExternalStore } from "react";
import { configuracionApi } from "../api/configuracion";
import { useAutoActualizar } from "./useAutoActualizar";

// Varias partes de la pantalla usan el hook: no se pregunta más de una vez cada 5 s
const MINIMO_MS = 5 * 1000;
let valor = null;
let pedidoAt = 0;
let enCurso = false;
const avisar = new Set();

function suscribir(fn) {
  avisar.add(fn);
  return () => avisar.delete(fn);
}

export function fijarModoInterno(nuevo) {
  const cambio = valor !== !!nuevo;
  valor = !!nuevo;
  pedidoAt = Date.now();
  if (cambio) avisar.forEach((fn) => fn());
}

function pedir() {
  if (enCurso || Date.now() - pedidoAt < MINIMO_MS) return Promise.resolve();
  enCurso = true;
  pedidoAt = Date.now();
  return configuracionApi
    .obtener()
    .then((d) => fijarModoInterno(d.modo_interno))
    .catch(() => {
      pedidoAt = 0; // se vuelve a intentar en la siguiente revisión
    })
    .finally(() => {
      enCurso = false;
    });
}

/** activo = la cuenta es de administración o parque vehicular (las de área no lo consultan). */
export function useModoInterno(activo = true) {
  useEffect(() => {
    if (activo) pedir();
  }, [activo]);
  useAutoActualizar(pedir, { activo });
  return useSyncExternalStore(suscribir, () => valor);
}
