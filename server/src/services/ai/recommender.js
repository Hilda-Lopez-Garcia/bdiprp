import { carreraCompatible } from '../applications.js';
import { afinidadPorPalabras } from './keywordFallback.js';

/**
 * Ordena los proyectos publicados compatibles con la carrera del estudiante,
 * del más afín al menos afín. Por ahora usa solo el respaldo por palabras clave.
 */
export function recomendar(estudiante, proyectos) {
  return proyectos
    .filter((p) => carreraCompatible(p, estudiante))
    .map((p) => {
      const aceptadas = p.postulaciones.filter((a) => a.estado === 'aceptada').length;
      const plazas = Math.max(p.numEstudiantes - aceptadas, 0);
      const { afinidad, razones } = afinidadPorPalabras(estudiante, p, plazas);
      return { proyecto: p, afinidad, razones };
    })
    .sort((a, b) => b.afinidad - a.afinidad);
}