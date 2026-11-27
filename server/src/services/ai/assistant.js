import { iaConfigurada, pedirTexto } from './client.js';

const CAMPOS = [
  'objetivo',
  'planteamiento',
  'justificacion',
  'alcances',
  'limitaciones',
  'actividades',
  'resultadosEsperados',
];

export async function redactarMotivacion(estudiante, proyecto) {
  if (iaConfigurada()) {
    try {
      const texto = await pedirTexto(
        'Eres un asistente que ayuda a estudiantes universitarios mexicanos a escribir una breve carta de motivación para postularse a un proyecto de residencia profesional. Escribe en primera persona, en español, tono sincero y profesional, máximo 600 caracteres, sin saludos ni firma. Usa solo los datos que se te dan, no inventes experiencia.',
        'Carrera: ' + estudiante.carrera +
          '\nPerfil del estudiante: ' + (estudiante.perfil || 'no especificado') +
          '\nProyecto: ' + proyecto.titulo +
          '\nÁrea: ' + proyecto.area +
          '\nPerfil requerido: ' + proyecto.perfilRequerido +
          '\nObjetivo: ' + proyecto.objetivo,
      );
      return { texto: texto.slice(0, 1000), fuente: 'ia' };
    } catch {
      /* cae al respaldo */
    }
  }
  const perfil = estudiante.perfil
    ? ' Cuento con conocimientos en: ' + estudiante.perfil.replace(/\.$/, '') + '.'
    : '';
  const texto =
    'Soy estudiante de ' + estudiante.carrera + ' y me interesa el proyecto "' + proyecto.titulo +
    '" porque se relaciona con el área de ' + proyecto.area + '.' + perfil +
    ' Me gustaría aplicar lo aprendido en mi carrera y contribuir al objetivo del proyecto con responsabilidad y compromiso.';
  return { texto: texto.slice(0, 1000), fuente: 'respaldo' };
}

function extraerJson(texto) {
  const limpio = texto.replace(/```json|```/g, '').trim();
  const inicio = limpio.indexOf('{');
  const fin = limpio.lastIndexOf('}');
  return JSON.parse(limpio.slice(inicio, fin + 1));
}

export async function redactarProyecto({ titulo, area, idea }) {
  if (iaConfigurada()) {
    try {
      const raw = await pedirTexto(
        'Eres un asistente académico del Instituto Tecnológico de Salina Cruz. Con el título, área e idea del usuario redacta una propuesta de proyecto de residencia profesional, en español formal y claro. Responde SOLO un objeto JSON con estas claves de texto: ' +
          CAMPOS.join(', ') +
          '. Cada valor de 2 a 4 oraciones. Las actividades pueden ir en líneas numeradas. No inventes cifras ni nombres de empresas.',
        'Título: ' + titulo + '\nÁrea: ' + area + '\nIdea: ' + (idea || 'sin detalles adicionales'),
      );
      const json = extraerJson(raw);
      if (CAMPOS.every((c) => typeof json[c] === 'string' && json[c].trim())) {
        const texto = {};
        CAMPOS.forEach((c) => {
          texto[c] = json[c].trim().slice(0, 4000);
        });
        return { campos: texto, fuente: 'ia' };
      }
    } catch {
      /* cae al respaldo */
    }
  }
  const detalle = idea ? ' ' + idea.trim() : '';
  return {
    fuente: 'respaldo',
    campos: {
      objetivo: 'Desarrollar el proyecto "' + titulo + '" en el área de ' + area + ', cumpliendo los requerimientos del organismo o departamento.' + detalle,
      planteamiento: 'Actualmente existe una necesidad en el área de ' + area + ' que no está cubierta de forma sistemática.' + detalle + ' Es necesario proponer una solución viable y medible.',
      justificacion: 'El proyecto permitirá mejorar los procesos relacionados con ' + area + ' y brindará al estudiante experiencia profesional aplicada a un caso real.',
      alcances: 'Diseño, desarrollo e implementación de la solución propuesta, con documentación y capacitación básica para los usuarios.',
      limitaciones: 'El proyecto se limita al periodo de residencia profesional y a los recursos disponibles en la institución u organismo.',
      actividades: '1. Diagnóstico y levantamiento de requerimientos.\n2. Diseño de la solución.\n3. Desarrollo e implementación.\n4. Pruebas y ajustes.\n5. Documentación y entrega final.',
      resultadosEsperados: 'Una solución funcional implementada, documentación técnica y un informe final de residencia profesional.',
    },
  };
}