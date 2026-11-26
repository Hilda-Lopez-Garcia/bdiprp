import crypto from 'node:crypto';
import { prisma } from '../db.js';

/** Devuelve la constancia del proyecto; si no existe, la crea con un código único. */
export async function obtenerOCrearConstancia(projectId, client = prisma) {
  const existente = await client.certificate.findUnique({ where: { projectId } });
  if (existente) return existente;
  const codigo = crypto.randomBytes(6).toString('hex').toUpperCase();
  return client.certificate.create({ data: { projectId, codigo } });
}