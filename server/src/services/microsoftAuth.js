// "Iniciar sesión con Microsoft" (Entra ID, OpenID Connect) con @azure/msal-node.
// Flujo: código de autorización + PKCE. El state, el nonce y el verificador
// PKCE viajan en una cookie httpOnly firmada que dura 10 minutos.

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ConfidentialClientApplication, CryptoProvider } from '@azure/msal-node';
import { env, microsoftConfig } from '../config/env.js';

export const SCOPES = ['openid', 'profile', 'email'];
export const COOKIE_STATE = 'ms_oauth';
export const COOKIE_PATH = '/api/auth/microsoft';
export const COOKIE_MAX_AGE_MS = 10 * 60 * 1000;

// Secreto distinto al de sesión: un token de estado nunca sirve como sesión.
const secretoEstado = () => `${env.jwtSecret}:ms-oauth-state`;
const cryptoMsal = new CryptoProvider();

let cliente = null;
let clienteClave = '';
let networkClientPruebas = null;

/** Solo para pruebas: sustituye la red de MSAL por un servidor simulado. */
export function usarRedSimuladaParaPruebas(networkClient) {
  networkClientPruebas = networkClient;
  cliente = null;
}

/** Cliente MSAL creado solo cuando se usa (sin variables MS_* no se inicializa nada). */
function clienteMsal() {
  const cfg = microsoftConfig();
  if (!cfg.habilitado) throw new Error('Inicio de sesión con Microsoft no configurado.');
  const clave = `${cfg.clientId}|${cfg.tenant}`;
  if (!cliente || clave !== clienteClave) {
    cliente = new ConfidentialClientApplication({
      auth: {
        clientId: cfg.clientId,
        authority: `https://login.microsoftonline.com/${cfg.tenant}`,
        clientSecret: cfg.clientSecret,
      },
      ...(networkClientPruebas ? { system: { networkClient: networkClientPruebas } } : {}),
    });
    clienteClave = clave;
  }
  return cliente;
}

/** Solo rutas internas ("/algo"); evita redirecciones abiertas. */
export function destinoSeguro(from) {
  if (typeof from !== 'string') return null;
  if (!from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) return null;
  return from.slice(0, 300);
}

/** Correo del id_token: email, o preferred_username, o upn. */
export function correoDeClaims(claims = {}) {
  return String(claims.email || claims.preferred_username || claims.upn || '').trim().toLowerCase();
}

export function dominioPermitido(email, dominio) {
  const at = email.lastIndexOf('@');
  return Boolean(dominio) && at > 0 && email.slice(at + 1) === dominio.toLowerCase();
}

/** "L231020101@dominio" → "L231020101"; cualquier otro correo → null. */
export function matriculaDeCorreo(email, dominio) {
  const m = String(email).trim().toLowerCase().match(/^l(\d{8,10})@(.+)$/);
  return m && m[2] === String(dominio).toLowerCase() ? `L${m[1]}` : null;
}

export function firmarEstado(datos) {
  return jwt.sign(datos, secretoEstado(), { expiresIn: Math.floor(COOKIE_MAX_AGE_MS / 1000) });
}

/** Devuelve { state, nonce, verifier, from } o null si falta, se alteró o expiró. */
export function leerEstado(valor) {
  if (!valor) return null;
  try {
    return jwt.verify(valor, secretoEstado());
  } catch {
    return null;
  }
}

/** Lee una cookie sin dependencias extra. */
export function leerCookie(req, nombre) {
  const header = req.headers.cookie || '';
  for (const parte of header.split(';')) {
    const i = parte.indexOf('=');
    if (i > 0 && parte.slice(0, i).trim() === nombre) {
      try {
        return decodeURIComponent(parte.slice(i + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** Paso 1: URL de Microsoft y valor de la cookie de estado. */
export async function iniciarLogin(from) {
  const { verifier, challenge } = await cryptoMsal.generatePkceCodes();
  const state = cryptoMsal.createNewGuid();
  const nonce = cryptoMsal.createNewGuid();
  const url = await clienteMsal().getAuthCodeUrl({
    scopes: SCOPES,
    redirectUri: microsoftConfig().redirectUri,
    state,
    nonce,
    codeChallenge: challenge,
    codeChallengeMethod: 'S256',
    prompt: 'select_account',
  });
  return { url, cookie: firmarEstado({ state, nonce, verifier, from: destinoSeguro(from) }) };
}

/**
 * Paso 2: canjea el código por tokens en el endpoint de tokens (directo, por
 * TLS; MSAL-node no verifica la firma del id_token).
 *
 * El nonce DEBE pasarse aquí: MSAL 7 compara el claim "nonce" del id_token con
 * request.nonce y, si no se pasa, lo compara contra undefined y lanza
 * nonce_mismatch aunque el id_token traiga el nonce correcto. Esa comparación
 * de MSAL es la única validación del nonce (no se repite a mano).
 */
export async function canjearCodigo(code, estado) {
  // Sin nonce esperado, MSAL aceptaría un id_token sin nonce: se exige siempre.
  if (typeof estado?.nonce !== 'string' || !estado.nonce) {
    throw new Error('Falta el nonce del inicio de sesión.');
  }
  const r = await clienteMsal().acquireTokenByCode({
    code,
    scopes: SCOPES,
    redirectUri: microsoftConfig().redirectUri,
    codeVerifier: estado.verifier,
    nonce: estado.nonce,
  });
  const claims = r.idTokenClaims ?? {};
  return { email: correoDeClaims(claims), nombre: claims.name || null };
}

/** Hash de un valor aleatorio que nadie conoce: la cuenta solo entra con Microsoft. */
export function hashInutilizable() {
  return bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
}
