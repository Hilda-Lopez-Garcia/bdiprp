// Reglas de identificación y credenciales.
// - Estudiantes: matrícula (L231020101 / 231020101) o L+matrícula@dominio, con NIP.
// - Docentes y personal: correo institucional, con NIP.
// - Organismos externos: su correo, con contraseña de al menos 8 caracteres.

import { ROLES } from '../domain/constants.js';

export const MAX_INTENTOS = 5;
export const MINUTOS_BLOQUEO = 15;

/**
 * Normaliza lo que el usuario escribe en "Matrícula o correo".
 * @returns {{tipo:'matricula'|'email', valor:string} | null}
 */
export function parseIdentificador(entrada, dominio) {
  const v = String(entrada ?? '').trim().toLowerCase();
  if (!v) return null;
  const m = v.match(/^l?(\d{8,10})(?:@(.+))?$/);
  if (m && (!m[2] || m[2] === dominio)) return { tipo: 'matricula', valor: `L${m[1]}` };
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return { tipo: 'email', valor: v };
  return null;
}

/** "nip" para cuentas institucionales, "password" para organismos externos. */
export const tipoCredencial = (rol) => (rol === ROLES.EXTERNO ? 'password' : 'nip');

/** Valida el formato de una credencial nueva. Devuelve un mensaje de error o null. */
export function validarCredencial(rol, valor) {
  if (tipoCredencial(rol) === 'nip') {
    return /^\d{4}$/.test(valor ?? '') ? null : 'El NIP debe tener exactamente 4 dígitos.';
  }
  return typeof valor === 'string' && valor.length >= 8 && valor.length <= 128
    ? null
    : 'La contraseña debe tener al menos 8 caracteres.';
}

export function estaBloqueado(user, ahora = new Date()) {
  return Boolean(user.bloqueadoHasta && user.bloqueadoHasta > ahora);
}

export function minutosRestantes(user, ahora = new Date()) {
  return Math.max(1, Math.ceil((user.bloqueadoHasta - ahora) / 60000));
}

/** Cambios a guardar tras un intento fallido (bloquea al llegar al máximo). */
export function registrarFallo(user, ahora = new Date()) {
  const intentos = (estaBloqueado(user, ahora) ? 0 : user.intentosFallidos) + 1;
  if (intentos >= MAX_INTENTOS) {
    return { intentosFallidos: 0, bloqueadoHasta: new Date(ahora.getTime() + MINUTOS_BLOQUEO * 60000) };
  }
  return { intentosFallidos: intentos, bloqueadoHasta: null };
}

// Límite por IP (memoria del proceso): evita probar NIP contra muchas cuentas.
const MAX_FALLOS_IP = 20;
const fallosPorIp = new Map();

export function ipBloqueada(ip, ahora = Date.now()) {
  const r = fallosPorIp.get(ip);
  if (!r || r.reinicio <= ahora) return false;
  return r.cuenta >= MAX_FALLOS_IP;
}

export function registrarFalloIp(ip, ahora = Date.now()) {
  const r = fallosPorIp.get(ip);
  if (!r || r.reinicio <= ahora) {
    fallosPorIp.set(ip, { cuenta: 1, reinicio: ahora + MINUTOS_BLOQUEO * 60000 });
  } else {
    r.cuenta += 1;
  }
}
