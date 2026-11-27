// Reglas de postulación. Las usan la API y el seed.
import { prisma } from '../db.js';
import { ESTADOS as E, ROLES as R } from '../domain/constants.js';
import { HttpError } from '../utils/httpError.js';
import { parseCarreras } from './projectSerializer.js';
import { avisarPostulacion } from './notificaciones.js';

/**
 * Estados en los que el proyecto es visible para los alumnos y acepta
 * postulaciones: publicado y aprobado (hasta que jefatura asigna).
 */
export const ESTADOS_ABIERTOS = [E.PUBLICADO, E.APROBADO];

/** La carrera del estudiante está entre las carreras objetivo del proyecto. */
export function carreraCompatible(project, user) {
  const carreras = Array.isArray(project.carrerasObjetivo)
    ? project.carrerasObjetivo
    : parseCarreras(project.carrerasObjetivo);
  return Boolean(user?.carrera) && carreras.includes(user.carrera);
}

/**
 * Por qué el usuario no puede postularse ({ status, message }), o null si puede.
 * `postulaciones` es la lista de postulaciones del proyecto.
 */
export function motivoNoPostulable(project, user, postulaciones = []) {
  if (!user) return { status: 401, message: 'Inicia sesión como estudiante para postularte.' };
  if (user.rol !== R.ESTUDIANTE) return { status: 403, message: 'Solo los estudiantes pueden postularse.' };
  if (!ESTADOS_ABIERTOS.includes(project.estado)) {
    return { status: 409, message: 'Este proyecto ya no recibe postulaciones.' };
  }
  if (postulaciones.some((a) => a.estudianteId === user.id)) {
    return { status: 409, message: 'Ya te postulaste a este proyecto.' };
  }
  if (!carreraCompatible(project, user)) {
    return { status: 403, message: 'Este proyecto no está dirigido a tu carrera.' };
  }
  return null;
}

export async function apply(projectId, user, motivacion = null, client = prisma) {
  const project = await client.project.findUnique({
    where: { id: projectId },
    include: { postulaciones: { select: { estudianteId: true } } },
  });
  if (!project) throw new HttpError(404, 'Proyecto no encontrado.');

  const bloqueo = motivoNoPostulable(project, user, project.postulaciones);
  if (bloqueo) throw new HttpError(bloqueo.status, bloqueo.message);

  const postulacion = await client.application.create({
    data: { projectId, estudianteId: user.id, motivacion: motivacion || null },
  });
  avisarPostulacion(project, user);
  return postulacion;
}