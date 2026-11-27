// Única puerta para cambiar el estado de un proyecto.
// Cada acción define desde qué estados aplica, a qué estado lleva,
// quién puede ejecutarla y qué condiciones extra debe cumplir.

import { z } from 'zod';
import { prisma } from '../db.js';
import {
  ROLES as R,
  ESTADOS as E,
  ESTADO_LABELS,
  ESTADOS_POSTULACION as EP,
  ROLES_STAFF,
  TIPOS,
} from '../domain/constants.js';
import { HttpError } from '../utils/httpError.js';
import { nextFolio } from './folio.js';
import { avisarCambioEstado, avisarProyectoNuevo } from './notificaciones.js';

const esInterno = (p) => p.tipo === TIPOS.INTERNO;
const esExterno = (p) => p.tipo === TIPOS.EXTERNO;

export const ACCIONES = {
  revisar_vinculacion: {
    etiqueta: 'Marcar como revisado por Vinculación',
    desde: [E.REGISTRADO],
    hacia: null,
    puede: (p, u) => esExterno(p) && u.rol === R.VINCULACION,
    valida: (p) => (p.revisadoVinculacion ? 'Vinculación ya revisó este proyecto.' : null),
    cambios: () => ({ revisadoVinculacion: true }),
  },
  validar_division: {
    etiqueta: 'Validar (División de Estudios)',
    desde: [E.REGISTRADO],
    hacia: null,
    puede: (p, u) => esExterno(p) && u.rol === R.DIVISION,
    valida: (p) => {
      if (!p.revisadoVinculacion) return 'Primero debe revisarlo Gestión Tecnológica y Vinculación.';
      if (p.validadoDivision) return 'División de Estudios ya validó este proyecto.';
      return null;
    },
    cambios: () => ({ validadoDivision: true }),
  },
  publicar: {
    etiqueta: 'Publicar en el banco',
    desde: [E.REGISTRADO],
    hacia: E.PUBLICADO,
    puede: (p, u) =>
      esInterno(p)
        ? (u.rol === R.DOCENTE && p.creadoPorId === u.id) || u.rol === R.JEFATURA
        : u.rol === R.DIVISION,
    valida: (p) =>
      esExterno(p) && !(p.revisadoVinculacion && p.validadoDivision)
        ? 'Un proyecto externo debe estar revisado por Vinculación y validado por División de Estudios antes de publicarse.'
        : null,
  },
  iniciar_revision: {
    etiqueta: 'Pasar a revisión de academia',
    desde: [E.PUBLICADO],
    hacia: E.EN_REVISION,
    puede: (_p, u) => u.rol === R.JEFATURA,
  },
  aprobar: {
    etiqueta: 'Aprobar',
    desde: [E.EN_REVISION],
    hacia: E.APROBADO,
    puede: (_p, u) => u.rol === R.JEFATURA,
  },
  asignar: {
    etiqueta: 'Asignar asesor y estudiantes',
    desde: [E.APROBADO],
    hacia: E.ASIGNADO,
    puede: (_p, u) => u.rol === R.JEFATURA,
    valida: (p) =>
      p.postulaciones && !p.postulaciones.some((a) => a.estado === EP.PENDIENTE)
        ? 'No hay postulaciones pendientes para asignar.'
        : null,
    requiereDatos: true,
  },
  canalizar: {
    etiqueta: 'Canalizar a Gestión Tecnológica y Vinculación',
    desde: [E.ASIGNADO],
    hacia: E.CANALIZADO,
    puede: (p, u) => esInterno(p) && u.rol === R.JEFATURA,
  },
  rechazar: {
    etiqueta: 'Rechazar',
    desde: [E.REGISTRADO, E.PUBLICADO, E.EN_REVISION],
    hacia: E.RECHAZADO,
    puede: (p, u) =>
      u.rol === R.JEFATURA ||
      (esExterno(p) && p.estado === E.REGISTRADO && [R.VINCULACION, R.DIVISION].includes(u.rol)),
    requiereObservaciones: true,
    peligro: true,
  },
  observar: {
    etiqueta: 'Agregar observación',
    desde: [E.REGISTRADO, E.PUBLICADO, E.EN_REVISION, E.APROBADO, E.ASIGNADO],
    hacia: null,
    puede: (_p, u) => ROLES_STAFF.includes(u.rol),
    requiereObservaciones: true,
  },
};

/** Devuelve por qué no se puede ejecutar la acción, o null si se puede. */
function motivoBloqueo(def, p, u) {
  if (!def.desde.includes(p.estado)) {
    return {
      status: 409,
      message: `Esta acción no aplica a un proyecto en estado "${ESTADO_LABELS[p.estado]}".`,
    };
  }
  if (!def.puede(p, u)) {
    return { status: 403, message: 'Tu rol no puede realizar esta acción sobre este proyecto.' };
  }
  const motivo = def.valida?.(p);
  return motivo ? { status: 409, message: motivo } : null;
}

/** Acciones que el usuario puede ejecutar ahora; el frontend dibuja solo estas. */
export function availableActions(p, u) {
  return Object.entries(ACCIONES)
    .filter(([, def]) => !motivoBloqueo(def, p, u))
    .map(([clave, def]) => ({
      clave,
      etiqueta: def.etiqueta,
      requiereObservaciones: Boolean(def.requiereObservaciones),
      requiereDatos: Boolean(def.requiereDatos),
      peligro: Boolean(def.peligro),
    }));
}

const asignacionSchema = z.object({
  asesorId: z.coerce.number().int().positive({ message: 'Selecciona un docente asesor.' }),
  estudianteIds: z
    .array(z.coerce.number().int().positive())
    .min(1, { message: 'Selecciona al menos un estudiante.' }),
});

async function aplicarAsignacion(tx, p, input) {
  const { asesorId: asesorElegido, estudianteIds } = asignacionSchema.parse(input);
  const asesorId = esInterno(p) && p.asesorPropuestoId ? p.asesorPropuestoId : asesorElegido;

  const asesor = await tx.user.findUnique({ where: { id: asesorId } });
  if (!asesor || asesor.rol !== R.DOCENTE) {
    throw new HttpError(400, 'El asesor seleccionado no es un docente válido.');
  }

  const ids = [...new Set(estudianteIds)];
  if (ids.length > p.numEstudiantes) {
    throw new HttpError(400, `Este proyecto admite como máximo ${p.numEstudiantes} estudiante(s).`);
  }
  const pendientes = new Set(
    p.postulaciones.filter((a) => a.estado === EP.PENDIENTE).map((a) => a.estudianteId),
  );
  if (ids.some((id) => !pendientes.has(id))) {
    throw new HttpError(400, 'Solo puedes asignar estudiantes con postulación pendiente en este proyecto.');
  }

  await tx.application.updateMany({
    where: { projectId: p.id, estudianteId: { in: ids } },
    data: { estado: EP.ACEPTADA },
  });
  await tx.application.updateMany({
    where: { projectId: p.id, estudianteId: { notIn: ids }, estado: EP.PENDIENTE },
    data: { estado: EP.RECHAZADA },
  });

  const estudiantes = await tx.user.findMany({ where: { id: { in: ids } }, select: { nombre: true } });
  return {
    data: { asesorAsignadoId: asesorId },
    nota: `Asesor: ${asesor.nombre}. Estudiantes: ${estudiantes.map((e) => e.nombre).join(', ')}.`,
  };
}

/**
 * Ejecuta una acción del flujo sobre un proyecto.
 * @param {number} projectId
 * @param {keyof ACCIONES} accion
 * @param {{id:number, rol:string}} user
 * @param {{observaciones?:string, asesorId?:number, estudianteIds?:number[]}} input
 */
export async function transition(projectId, accion, user, input = {}, client = prisma) {
  const def = ACCIONES[accion];
  if (!def) throw new HttpError(400, 'Acción no válida.');

  return client.$transaction(async (tx) => {
    const p = await tx.project.findUnique({
      where: { id: projectId },
      include: { postulaciones: true },
    });
    if (!p) throw new HttpError(404, 'Proyecto no encontrado.');

    const bloqueo = motivoBloqueo(def, p, user);
    if (bloqueo) throw new HttpError(bloqueo.status, bloqueo.message);

    const observaciones = input.observaciones?.trim() || null;
    if (def.requiereObservaciones && !observaciones) {
      throw new HttpError(400, 'Escribe una observación para continuar.');
    }

    let data = { ...(def.cambios?.(p) ?? {}) };
    if (def.hacia) data.estado = def.hacia;

    let nota = null;
    if (accion === 'asignar') {
      const resultado = await aplicarAsignacion(tx, p, input);
      data = { ...data, ...resultado.data };
      nota = resultado.nota;
    }

    const actualizado = await tx.project.update({ where: { id: p.id }, data });

    await tx.revision.create({
      data: {
        projectId: p.id,
        autorId: user.id,
        accion,
        estadoAnterior: p.estado,
        estadoNuevo: actualizado.estado,
        observaciones: [nota, observaciones].filter(Boolean).join(' ') || null,
      },
    });

    // Fase 3: aquí se dispara la notificación por correo.
    let aceptados = [];
    if (accion === 'asignar') {
      const filas = await tx.application.findMany({
        where: { projectId: p.id, estado: EP.ACEPTADA },
        select: { estudianteId: true },
      });
      aceptados = filas.map((f) => f.estudianteId);
    }
    avisarCambioEstado(actualizado, accion, aceptados);
    return actualizado;
  });
}

/** Registra un proyecto nuevo con folio único y su primera entrada de historial. */
export async function registerProject(data, user, client = prisma) {
  return client.$transaction(async (tx) => {
    const folio = await nextFolio(tx);
    const proyecto = await tx.project.create({
      data: { ...data, folio, estado: E.REGISTRADO, creadoPorId: user.id },
    });
    await tx.revision.create({
      data: {
        projectId: proyecto.id,
        autorId: user.id,
        accion: 'registrar',
        estadoAnterior: null,
        estadoNuevo: E.REGISTRADO,
      },
    });
    avisarProyectoNuevo(proyecto, user);
    return proyecto;
  });
}
