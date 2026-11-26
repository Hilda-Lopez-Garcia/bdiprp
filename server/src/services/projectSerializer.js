import { ESTADOS_POSTULACION as EP } from '../domain/constants.js';

const usuarioBasico = (u) => (u ? { id: u.id, nombre: u.nombre } : null);

export function parseCarreras(valor) {
  try {
    const arr = JSON.parse(valor);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

/** Convierte un proyecto de Prisma al formato de la API. */
export function serializeProject(p) {
  const { carrerasObjetivo, creadoPor, asesorPropuesto, asesorAsignado, _count, ...resto } = p;
  const aceptadas = p.postulaciones
    ? p.postulaciones.filter((a) => a.estado === EP.ACEPTADA).length
    : 0;
  return {
    ...resto,
    carrerasObjetivo: parseCarreras(carrerasObjetivo),
    creadoPor: usuarioBasico(creadoPor),
    asesorPropuesto: usuarioBasico(asesorPropuesto),
    asesorAsignado: usuarioBasico(asesorAsignado),
    totalPostulaciones: _count?.postulaciones ?? p.postulaciones?.length ?? 0,
    plazasDisponibles: Math.max(p.numEstudiantes - aceptadas, 0),
  };
}

export function publicUser(u) {
  if (!u) return null;
  const { passwordHash, intentosFallidos, bloqueadoHasta, ...resto } = u;
  return resto;
}
