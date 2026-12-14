// src/hooks/useDatos.js
// Patrón común para pedir los datos de una pantalla:
//  - recuerda la última respuesta de cada "clave" mientras la pestaña está abierta:
//    al regresar a una pantalla se ve al instante lo de antes y se actualiza por
//    detrás (sin "Cargando..." de nuevo);
//  - se actualiza solo con lo que hacen los demás usuarios (useAutoActualizar);
//  - si una actualización falla, se conserva lo que ya se ve.
//
//   const { datos, cargando, error, recargar, setDatos } =
//     useDatos("ordenes-compra:enviada", () => ordenesCompraApi.listar({ estado: "enviada" }));
//
// La clave debe incluir todo lo que cambia la consulta (filtros, id). Con clave
// null no se pide nada. La memoria se borra al iniciar y al cerrar sesión
// (limpiarDatos), para que una cuenta nunca vea lo que quedó de otra.
import { useCallback, useEffect, useRef, useState } from "react";
import { useAutoActualizar } from "./useAutoActualizar";

const memoria = new Map();

export function limpiarDatos() {
  memoria.clear();
}

export function useDatos(clave, cargar, { auto = true, mensajeError = "No se pudo cargar la información" } = {}) {
  const [estado, setEstado] = useState(() => ({
    clave,
    datos: clave != null && memoria.has(clave) ? memoria.get(clave) : null,
    cargando: clave != null && !memoria.has(clave),
    error: "",
  }));

  // Si cambia la clave, se parte de lo que haya en memoria para la nueva
  if (estado.clave !== clave) {
    const enMemoria = clave != null && memoria.has(clave);
    setEstado({ clave, datos: enMemoria ? memoria.get(clave) : null, cargando: clave != null && !enMemoria, error: "" });
  }

  // Siempre la versión más reciente de "cargar" (con los filtros actuales)
  const ultimo = useRef(cargar);
  useEffect(() => {
    ultimo.current = cargar;
  });

  const pedir = useCallback(
    (silencioso) => {
      if (clave == null) return Promise.resolve();
      const pedida = clave;
      return Promise.resolve(ultimo.current())
        .then((datos) => {
          memoria.set(pedida, datos);
          // Si mientras tanto cambió la clave, esta respuesta ya no se muestra
          setEstado((e) => (e.clave === pedida ? { ...e, datos, cargando: false, error: "" } : e));
        })
        .catch((err) => {
          if (silencioso) return;
          setEstado((e) =>
            e.clave === pedida ? { ...e, cargando: false, error: err?.message || mensajeError } : e
          );
        });
    },
    [clave, mensajeError]
  );

  // Al abrir (o cambiar de clave): si ya había datos en memoria, el error no se muestra
  useEffect(() => {
    pedir(clave != null && memoria.has(clave));
  }, [pedir, clave]);

  useAutoActualizar(() => pedir(true), { activo: auto && clave != null });

  // Cambiar los datos en pantalla (p. ej. tras guardar) y en la memoria
  const setDatos = useCallback(
    (cambio) => {
      setEstado((e) => {
        const datos = typeof cambio === "function" ? cambio(e.datos) : cambio;
        if (e.clave != null) memoria.set(e.clave, datos);
        return { ...e, datos };
      });
    },
    []
  );

  return {
    datos: estado.datos,
    cargando: estado.cargando,
    error: estado.error,
    recargar: () => pedir(false),
    setDatos,
  };
}
