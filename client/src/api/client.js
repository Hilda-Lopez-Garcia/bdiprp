const TOKEN_KEY = 'bdiprp_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/**
 * Llama a la API y devuelve data. Lanza un Error con el mensaje del
 * servidor (en español) si la respuesta no es exitosa.
 */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = 'Bearer ' + token;

  let res;
  try {
    res = await fetch('/api' + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new Error('No se pudo conectar con el servidor. Revisa tu conexión.');
  }

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* respuesta sin cuerpo */
  }

  if (!res.ok) {
    const err = new Error(payload?.error?.message || 'Ocurrió un error inesperado.');
    err.status = res.status;
    err.details = payload?.error?.details;
    if (res.status === 401 && path !== '/auth/login') {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:expired'));
    }
    throw err;
  }
  return payload?.data;
}

/** Convierte un objeto de filtros en query string, omitiendo vacíos. */
export function toQuery(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') q.set(k, v);
  });
  const s = q.toString();
  return s ? '?' + s : '';
}

/** Descarga un archivo protegido (PDF) enviando el token de sesión. */
export async function descargarArchivo(path, nombreSugerido) {
  const headers = {};
  const token = tokenStore.get();
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await fetch('/api' + path, { headers });
  if (!res.ok) {
    let mensaje = 'No se pudo descargar el archivo.';
    try {
      const payload = await res.json();
      mensaje = payload?.error?.message || mensaje;
    } catch {
      /* sin cuerpo */
    }
    throw new Error(mensaje);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreSugerido;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}