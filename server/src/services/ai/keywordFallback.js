// Recomendador de respaldo: compara el perfil del estudiante con el proyecto
// por palabras clave. No necesita IA ni conexión.

const STOP = new Set([
  'para', 'con', 'los', 'las', 'del', 'que', 'una', 'uno', 'por', 'como',
  'sus', 'muy', 'mas', 'sin', 'sobre', 'entre', 'desde', 'este', 'esta',
  'estos', 'estas', 'ser', 'son', 'tiene', 'tener', 'hay', 'todo', 'cada',
  'otro', 'otra', 'conocimientos', 'manejo', 'habilidades',
]);

export function normalizar(texto) {
  return String(texto || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');
}

export function tokens(texto) {
  const lista = normalizar(texto)
    .split(/\s+/)
    .filter((t) => t.length >= 3 && !STOP.has(t));
  return [...new Set(lista)];
}

/** Devuelve { afinidad: 0-98, razones: [texto] } */
export function afinidadPorPalabras(estudiante, proyecto, plazas = 0) {
  const razones = [];
  let puntos = 30;
  razones.push(
    'Tu carrera (' + estudiante.carrera + ') es una de las carreras a las que va dirigido el proyecto.',
  );

  const delEstudiante = tokens(estudiante.perfil);
  const textoProyecto = [
    proyecto.titulo,
    proyecto.area,
    proyecto.perfilRequerido,
    proyecto.objetivo,
    proyecto.actividades,
  ].join(' ');
  const delProyecto = new Set(tokens(textoProyecto));
  const coincidencias = delEstudiante.filter((t) => delProyecto.has(t));

  if (coincidencias.length > 0) {
    puntos += Math.min(coincidencias.length, 6) * 10;
    razones.push('Coincide con tu perfil: ' + coincidencias.slice(0, 5).join(', ') + '.');
  } else if (!estudiante.perfil) {
    razones.push('Completa tu perfil de habilidades para obtener recomendaciones más precisas.');
  }

  if (plazas > 0) {
    puntos += 8;
    razones.push('Todavía hay ' + plazas + (plazas === 1 ? ' plaza disponible.' : ' plazas disponibles.'));
  }

  return { afinidad: Math.min(puntos, 98), razones };
}