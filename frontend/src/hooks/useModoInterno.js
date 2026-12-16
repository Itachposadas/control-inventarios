// src/hooks/useModoInterno.js
// ¿El sistema está en operación interna? (solo administración y parque vehicular
// lo usan; las áreas no pueden entrar). Se guarda una sola copia para todas las
// pantallas y se vuelve a pedir al servidor como máximo una vez por minuto.
//   const modoInterno = useModoInterno(activo);   // true | false | null (aún no se sabe)
// La pantalla de Configuración avisa el cambio al instante con fijarModoInterno().
import { useEffect, useSyncExternalStore } from "react";
import { configuracionApi } from "../api/configuracion";

const VIGENCIA_MS = 60 * 1000;
let valor = null;
let pedidoAt = 0;
const avisar = new Set();

function suscribir(fn) {
  avisar.add(fn);
  return () => avisar.delete(fn);
}

export function fijarModoInterno(nuevo) {
  valor = !!nuevo;
  pedidoAt = Date.now();
  avisar.forEach((fn) => fn());
}

function pedir() {
  if (Date.now() - pedidoAt < VIGENCIA_MS) return;
  pedidoAt = Date.now();
  configuracionApi
    .obtener()
    .then((d) => fijarModoInterno(d.modo_interno))
    .catch(() => {
      pedidoAt = 0; // se vuelve a intentar en la siguiente pantalla
    });
}

/** activo = la cuenta es de administración o parque vehicular (las de área no lo consultan). */
export function useModoInterno(activo = true) {
  useEffect(() => {
    if (activo) pedir();
  }, [activo]);
  return useSyncExternalStore(suscribir, () => valor);
}
