// src/api/client.js
// Cliente único para hablar con el backend Flask.

// Se puede cambiar con VITE_API_URL en frontend/.env (ej. al subir a un servidor)
export const API_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

export const TOKEN_KEY = "token";

// Evento que avisa a AuthContext que la sesión expiró o ya no es válida
export const AUTH_EXPIRED_EVENT = "auth:expired";

// Aviso que se muestra una vez en el login (p. ej. sesión cerrada por operación interna)
export const AVISO_LOGIN_KEY = "aviso_login";

// Evento que avisa que el backend exige cambiar la contraseña antes de seguir
export const CAMBIAR_PASSWORD_EVENT = "auth:cambiar-password";

/** Milisegundos (epoch) en que vence el token guardado, o null si no hay. */
export function venceToken() {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.exp ? payload.exp * 1000 : null;
  } catch {
    return null;
  }
}

function apiError(status, data) {
  const err = new Error(data?.msg || "Error inesperado");
  // Compatible con el `err.response.data.msg` que ya usan las pantallas
  err.response = { status, data };
  return err;
}

/**
 * Hace una petición al backend y devuelve el JSON.
 * - Agrega el token automáticamente (salvo `auth: false`).
 * - Si el backend responde 401, dispara AUTH_EXPIRED_EVENT.
 * - Nunca truena si la respuesta no es JSON (ej. error 500 en HTML).
 * - `body` puede ser un objeto (se envía como JSON) o un FormData (archivos).
 * - `blob: true` devuelve el contenido binario (ej. una foto) en lugar de JSON.
 * - `onProgreso(porcentaje)`: solo con FormData; avisa cuánto se ha enviado
 *   (0–100). fetch no informa el avance de la subida, así que en ese caso se
 *   usa XMLHttpRequest.
 */
export async function request(path, { method = "GET", body, auth = true, blob = false, onProgreso = null } = {}) {
  const esFormData = body instanceof FormData;
  // Con FormData el navegador pone el Content-Type (multipart) por sí mismo
  const headers = esFormData ? {} : { "Content-Type": "application/json" };
  if (auth) {
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let status, ok, text;
  if (onProgreso && esFormData) {
    ({ status, ok, text } = await enviarConProgreso(`${API_URL}${path}`, method, headers, body, onProgreso));
  } else {
    let r;
    try {
      r = await fetch(`${API_URL}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : esFormData ? body : JSON.stringify(body),
      });
    } catch {
      throw apiError(0, { msg: "No se pudo conectar con el servidor" });
    }
    if (blob && r.ok) return r.blob();
    status = r.status;
    ok = r.ok;
    text = await r.text();
  }

  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!ok) {
    if (status === 401 && auth) {
      // Operación interna: el login muestra por qué se cerró la sesión del área
      if (data?.codigo === "modo_interno") {
        try {
          sessionStorage.setItem(AVISO_LOGIN_KEY, data.msg);
        } catch {
          /* sin sessionStorage: solo se cierra la sesión */
        }
      }
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
    }
    if (status === 403 && data?.codigo === "cambiar_password") {
      window.dispatchEvent(new Event(CAMBIAR_PASSWORD_EVENT));
    }
    throw apiError(status, data || { msg: `Error del servidor (${status})` });
  }

  return data;
}

/** Envía un FormData con XMLHttpRequest para poder informar el avance de la subida. */
function enviarConProgreso(url, method, headers, body, onProgreso) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    Object.entries(headers).forEach(([nombre, valor]) => xhr.setRequestHeader(nombre, valor));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgreso(Math.min(100, Math.round((e.loaded / e.total) * 100)));
    };
    // Terminó de enviarse; falta que el servidor la guarde y responda
    xhr.upload.onload = () => onProgreso(100);
    xhr.onload = () =>
      resolve({ status: xhr.status, ok: xhr.status >= 200 && xhr.status < 300, text: xhr.responseText });
    xhr.onerror = xhr.onabort = xhr.ontimeout = () =>
      reject(apiError(0, { msg: "No se pudo conectar con el servidor" }));
    xhr.send(body);
  });
}

/** Arma "?a=1&b=2" ignorando valores vacíos. */
export function toQuery(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) qs.set(k, v);
  });
  const s = qs.toString();
  return s ? `?${s}` : "";
}
