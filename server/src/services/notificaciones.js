import { prisma } from '../db.js';
import { enviarCorreo } from './mailer.js';
import { ESTADO_LABELS } from '../domain/constants.js';
import { parseCarreras } from './projectSerializer.js';

// Jefes de carrera. Los correos reales aun no existen: todo se redirige a MAIL_TEST_*.
const JEFES = [
  { nombre: 'Ing. Lino Rafael Gil Rodriguez', claves: ['mecanica', 'ferroviaria'] },
  { nombre: 'Esteban Gutemberg Oviedo', claves: ['quimica', 'acuicultura'] },
  { nombre: 'Dolores Sosa', claves: ['gestion empresarial', 'administracion'] },
  { nombre: 'Anita del Carmen Morales', claves: ['sistemas', 'tics', 'informatica', 'electronica'] },
];

function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

// Jefes que corresponden a las carreras a las que va dirigido el proyecto.
export function jefesPorCarreras(carreras = []) {
  const textos = carreras.map(normalizar);
  return JEFES.filter((j) => j.claves.some((c) => textos.some((t) => t.includes(c))));
}

// Destino de prueba segun el tipo de destinatario.
function destinoPrueba(tipo) {
  if (tipo === 'jefe') return process.env.MAIL_TEST_JEFES;
  if (tipo === 'docente') return process.env.MAIL_TEST_DOCENTES;
  return process.env.MAIL_TEST_ESTUDIANTES;
}

// Guarda copia en la tabla Notification (si hay usuario) y envia sin bloquear.
export function avisar({ tipo, usuarioId = null, asunto, cuerpo }) {
  if (process.env.AVISOS_DESACTIVADOS === '1') return;
  const para = destinoPrueba(tipo);
  console.log('[aviso] preparando "' + asunto + '" para ' + (para || 'SIN DESTINO'));
  const tarea = (async () => {
    let registro = null;
    if (usuarioId) {
      try {
        registro = await prisma.notification.create({
          data: { userId: usuarioId, asunto, cuerpo, enviado: false },
        });
      } catch (err) {
        console.error('[aviso] No se guardo la notificacion: ' + err.message);
      }
    }
    if (!para) return;
    const ok = await enviarCorreo({ para, asunto, texto: cuerpo });
    if (ok && registro) {
      await prisma.notification
        .update({ where: { id: registro.id }, data: { enviado: true } })
        .catch(() => {});
    }
  })();
  tarea.catch((err) => console.error('[aviso] Error: ' + err.message));
}

const PIE = '\n\nBanco Digital de Proyectos de Residencia Profesional - ITSAL';

export const plantillas = {
  postulacionEstudiante: (proyecto) => ({
    asunto: 'Postulacion registrada: ' + proyecto.titulo,
    cuerpo: 'Tu postulacion al proyecto "' + proyecto.titulo + '" (folio ' + (proyecto.folio || 'en proceso') + ') fue registrada. Te avisaremos cuando cambie su estado.' + PIE,
  }),
  proyectoRegistradoDocente: (proyecto) => ({
    asunto: 'Proyecto registrado: ' + proyecto.titulo,
    cuerpo: 'Tu proyecto "' + proyecto.titulo + '" (folio ' + (proyecto.folio || 'en proceso') + ') fue registrado correctamente.' + PIE,
  }),
  proyectoNuevoJefe: (proyecto, jefe) => ({
    asunto: 'Proyecto por revisar: ' + proyecto.titulo,
    cuerpo: 'Estimado(a) ' + jefe + ': se registro el proyecto "' + proyecto.titulo + '" (folio ' + (proyecto.folio || 'en proceso') + ') dirigido a su carrera y requiere revision.' + PIE,
  }),
  cambioEstadoDocente: (proyecto, estado) => ({
    asunto: 'Tu proyecto cambio a: ' + estado,
    cuerpo: 'El proyecto "' + proyecto.titulo + '" (folio ' + (proyecto.folio || 'en proceso') + ') ahora esta en estado: ' + estado + '.' + PIE,
  }),
  asignacionEstudiante: (proyecto) => ({
    asunto: 'Fuiste asignado al proyecto: ' + proyecto.titulo,
    cuerpo: 'Felicidades: fuiste aceptado en el proyecto "' + proyecto.titulo + '" (folio ' + (proyecto.folio || 'en proceso') + ').' + PIE,
  }),
};
const AVISAN_DOCENTE = ['publicar', 'iniciar_revision', 'aprobar', 'asignar', 'rechazar'];

// Docente registra un proyecto: confirmacion al docente y aviso a los jefes de carrera.
export function avisarProyectoNuevo(proyecto, usuario) {
  const m1 = plantillas.proyectoRegistradoDocente(proyecto);
  avisar({ tipo: 'docente', usuarioId: usuario.id, asunto: m1.asunto, cuerpo: m1.cuerpo });
  const jefes = jefesPorCarreras(parseCarreras(proyecto.carrerasObjetivo));
  for (const j of jefes) {
    const m = plantillas.proyectoNuevoJefe(proyecto, j.nombre);
    avisar({ tipo: 'jefe', asunto: m.asunto, cuerpo: m.cuerpo });
  }
}

// Cambio de estado: aviso al docente y, al asignar, a los estudiantes aceptados.
export function avisarCambioEstado(proyecto, accion, estudianteIds = []) {
  console.log('[aviso] cambio de estado: ' + accion);
  if (!AVISAN_DOCENTE.includes(accion)) return;
  const estado = ESTADO_LABELS[proyecto.estado] || proyecto.estado;
  const m = plantillas.cambioEstadoDocente(proyecto, estado);
  avisar({ tipo: 'docente', usuarioId: proyecto.creadoPorId, asunto: m.asunto, cuerpo: m.cuerpo });
  if (accion === 'asignar') {
    for (const id of estudianteIds) {
      const e = plantillas.asignacionEstudiante(proyecto);
      avisar({ tipo: 'estudiante', usuarioId: id, asunto: e.asunto, cuerpo: e.cuerpo });
    }
  }
}

// Estudiante se postula: confirmacion al estudiante.
export function avisarPostulacion(proyecto, estudiante) {
  const m = plantillas.postulacionEstudiante(proyecto);
  avisar({ tipo: 'estudiante', usuarioId: estudiante.id, asunto: m.asunto, cuerpo: m.cuerpo });
}