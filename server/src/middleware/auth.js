import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../db.js';
import { HttpError } from '../utils/httpError.js';

export function signToken(user) {
  return jwt.sign({ sub: String(user.id), rol: user.rol }, env.jwtSecret, { expiresIn: '8h' });
}

/** Exige un JWT válido y carga el usuario actualizado en req.user. */
export async function requireAuth(req, _res, next) {
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema !== 'Bearer' || !token) {
    throw new HttpError(401, 'Inicia sesión para continuar.');
  }
  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new HttpError(401, 'Tu sesión expiró. Inicia sesión de nuevo.');
  }
  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user) throw new HttpError(401, 'La cuenta ya no existe.');
  req.user = user;
  next();
}

/**
 * Para rutas públicas: si llega un token válido carga req.user; si no
 * hay token o no es válido, continúa como visitante (req.user = null).
 */
export async function optionalAuth(req, _res, next) {
  req.user = null;
  const [esquema, token] = (req.headers.authorization || '').split(' ');
  if (esquema === 'Bearer' && token) {
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      req.user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
    } catch {
      /* token inválido o expirado: se trata como visitante */
    }
  }
  next();
}

/** Permite el paso solo a los roles indicados. Usar después de requireAuth. */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user?.rol)) {
      throw new HttpError(403, 'No tienes permiso para realizar esta acción.');
    }
    next();
  };
