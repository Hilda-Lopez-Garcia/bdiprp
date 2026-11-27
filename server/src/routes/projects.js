import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import {
  ROLES as R,
  ROLES_STAFF,
  ESTADOS as E,
  ESTADO_LABELS,
  TIPOS,
  CARRERAS,
  AREAS,
  DEPARTAMENTOS,
  MAX_ESTUDIANTES_POR_PROYECTO,
  periodoActual,
} from '../domain/constants.js';
import { availableActions, registerProject, transition } from '../services/projectWorkflow.js';
import { serializeProject } from '../services/projectSerializer.js';
import { apply, motivoNoPostulable, ESTADOS_ABIERTOS } from '../services/applications.js';
import { HttpError } from '../utils/httpError.js';

// Solo GET /:id es público (proyectos abiertos a postulación). Todo lo demás exige sesión.
const router = Router();

const texto = (min, campo) =>
  z.string().trim().min(min, { message: `${campo}: escribe al menos ${min} caracteres.` }).max(4000);

const projectSchema = z.object({
  titulo: texto(5, 'Título').max(200),
  departamento: z.enum(DEPARTAMENTOS, { message: 'Selecciona un departamento.' }).optional().nullable(),
  area: z.string().trim().min(3, { message: 'Selecciona un área o escribe una en "Otro".' }).max(80, { message: 'El área es demasiado larga (máximo 80 caracteres).' }),
  carrerasObjetivo: z
    .array(z.enum(CARRERAS))
    .min(1, { message: 'Selecciona al menos una carrera.' }),
  perfilRequerido: texto(10, 'Perfil requerido'),
  numEstudiantes: z.coerce
    .number()
    .int()
    .min(1, { message: 'El proyecto necesita al menos un estudiante.' })
    .max(MAX_ESTUDIANTES_POR_PROYECTO, {
      message: `Máximo ${MAX_ESTUDIANTES_POR_PROYECTO} estudiantes por proyecto.`,
    }),
  asesorPropuestoId: z.coerce.number().int().positive().optional().nullable(),
  objetivo: texto(10, 'Objetivo'),
  planteamiento: texto(10, 'Planteamiento del problema'),
  justificacion: texto(10, 'Justificación'),
  alcances: texto(5, 'Alcances'),
  limitaciones: texto(5, 'Limitaciones'),
  actividades: texto(10, 'Actividades'),
  resultadosEsperados: texto(10, 'Resultados esperados'),
});

const includeDetalle = {
  creadoPor: true,
  asesorPropuesto: true,
  asesorAsignado: true,
  postulaciones: {
    include: { estudiante: { select: { id: true, nombre: true, carrera: true, perfil: true } } },
    orderBy: { createdAt: 'asc' },
  },
  revisiones: {
    include: { autor: { select: { id: true, nombre: true, rol: true } } },
    orderBy: { createdAt: 'asc' },
  },
};

const ESTADOS_VISIBLES_DOCENTES = [E.PUBLICADO, E.EN_REVISION, E.APROBADO, E.ASIGNADO, E.CANALIZADO];

function esResponsable(p, u) {
  return p.creadoPorId === u.id || p.asesorPropuestoId === u.id || p.asesorAsignadoId === u.id;
}

function puedeVer(p, u) {
  if (!u) return ESTADOS_ABIERTOS.includes(p.estado); // visitante: solo catálogo público
  if (ROLES_STAFF.includes(u.rol) || esResponsable(p, u)) return true;
  if (u.rol === R.DOCENTE) return ESTADOS_VISIBLES_DOCENTES.includes(p.estado);
  if (u.rol === R.ESTUDIANTE) {
    return ESTADOS_ABIERTOS.includes(p.estado) || p.postulaciones.some((a) => a.estudianteId === u.id);
  }
  return false;
}

async function validarAsesor(id) {
  if (!id) return;
  const asesor = await prisma.user.findUnique({ where: { id } });
  if (!asesor || asesor.rol !== R.DOCENTE) {
    throw new HttpError(400, 'El asesor propuesto debe ser un docente registrado.');
  }
}

function datosDesdeFormulario(body, user) {
  const d = projectSchema.parse(body ?? {});
  const departamento = d.departamento ?? (user.rol === R.DOCENTE ? user.departamento : null);
  if (user.rol === R.DOCENTE && !departamento) {
    throw new HttpError(400, 'Selecciona el departamento del proyecto.');
  }
  return {
    ...d,
    departamento,
    carrerasObjetivo: JSON.stringify(d.carrerasObjetivo),
    asesorPropuestoId: user.rol === R.DOCENTE ? user.id : (d.asesorPropuestoId ?? null),
  };
}

async function cargarProyecto(id) {
  const p = await prisma.project.findUnique({ where: { id }, include: includeDetalle });
  if (!p) throw new HttpError(404, 'Proyecto no encontrado.');
  return p;
}

/** Detalle filtrado según quién lo pide (u = null para visitantes). */
function detalleParaUsuario(p, u) {
  const base = serializeProject(p);
  const veTodo = Boolean(u) && (ROLES_STAFF.includes(u.rol) || esResponsable(p, u));
  const bloqueo = motivoNoPostulable(p, u, p.postulaciones);
  const interesaPostular = !u || u.rol === R.ESTUDIANTE;
  return {
    ...base,
    postulaciones: veTodo ? p.postulaciones : [],
    revisiones: u ? p.revisiones : [],
    miPostulacion: u ? (p.postulaciones.find((a) => a.estudianteId === u.id) ?? null) : null,
    acciones: u ? availableActions(p, u) : [],
    puedeEditar: Boolean(u) && p.creadoPorId === u.id && p.estado === E.REGISTRADO,
    puedePostularse: !bloqueo,
    // Se muestra al visitante o al estudiante cuando el proyecto sigue abierto.
    motivoNoPostulable:
      bloqueo && interesaPostular && ESTADOS_ABIERTOS.includes(p.estado) ? bloqueo.message : null,
  };
}

const idParam = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador no válido.');
  return id;
};

// Lista para bandejas de trabajo (staff) o "Mis proyectos" (docente/externo).
router.get('/', requireAuth, requireRole(R.DOCENTE, R.EXTERNO, ...ROLES_STAFF), async (req, res) => {
  const u = req.user;
  const where = {};
  if (u.rol === R.DOCENTE) {
    where.OR = [{ creadoPorId: u.id }, { asesorPropuestoId: u.id }, { asesorAsignadoId: u.id }];
  } else if (u.rol === R.EXTERNO) {
    where.creadoPorId = u.id;
  }
  if (req.query.estado && ESTADO_LABELS[req.query.estado]) where.estado = req.query.estado;
  if (req.query.tipo && Object.values(TIPOS).includes(req.query.tipo)) where.tipo = req.query.tipo;

  const proyectos = await prisma.project.findMany({
    where,
    include: {
      creadoPor: true,
      asesorPropuesto: true,
      asesorAsignado: true,
      postulaciones: { select: { estado: true } },
      _count: { select: { postulaciones: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ data: proyectos.map(({ postulaciones, ...p }) => serializeProject({ ...p, postulaciones })) });
});

router.post('/', requireAuth, requireRole(R.DOCENTE, R.EXTERNO), async (req, res) => {
  const u = req.user;
  const datos = datosDesdeFormulario(req.body, u);
  await validarAsesor(datos.asesorPropuestoId);
  const proyecto = await registerProject(
    {
      ...datos,
      tipo: u.rol === R.DOCENTE ? TIPOS.INTERNO : TIPOS.EXTERNO,
      organismo: u.rol === R.EXTERNO ? u.organismo : null,
      periodo: periodoActual(),
    },
    u,
  );
  res.status(201).json({ data: { id: proyecto.id, folio: proyecto.folio } });
});

router.get('/:id', optionalAuth, async (req, res) => {
  const p = await cargarProyecto(idParam(req));
  if (!puedeVer(p, req.user)) throw new HttpError(404, 'Proyecto no encontrado.');
  res.json({ data: detalleParaUsuario(p, req.user) });
});

router.put('/:id', requireAuth, requireRole(R.DOCENTE, R.EXTERNO), async (req, res) => {
  const id = idParam(req);
  const p = await prisma.project.findUnique({ where: { id } });
  if (!p || p.creadoPorId !== req.user.id) throw new HttpError(404, 'Proyecto no encontrado.');
  if (p.estado !== E.REGISTRADO) {
    throw new HttpError(409, 'Solo puedes editar un proyecto mientras está en estado "Registrado".');
  }
  const datos = datosDesdeFormulario(req.body, req.user);
  await validarAsesor(datos.asesorPropuestoId);
  await prisma.$transaction([
    prisma.project.update({ where: { id }, data: datos }),
    prisma.revision.create({
      data: { projectId: id, autorId: req.user.id, accion: 'editar', estadoAnterior: p.estado, estadoNuevo: p.estado },
    }),
  ]);
  res.json({ data: { id } });
});

const transitionSchema = z.object({
  accion: z.string().min(1),
  observaciones: z.string().max(2000).optional().nullable(),
  asesorId: z.coerce.number().int().optional(),
  estudianteIds: z.array(z.coerce.number().int()).optional(),
});

router.post('/:id/transitions', requireAuth, async (req, res) => {
  const id = idParam(req);
  const { accion, ...input } = transitionSchema.parse(req.body ?? {});
  await transition(id, accion, req.user, input);
  const p = await cargarProyecto(id);
  res.json({ data: detalleParaUsuario(p, req.user) });
});

const postulacionSchema = z.object({
  motivacion: z.string().trim().max(1000).optional().nullable(),
});

router.post('/:id/applications', requireAuth, requireRole(R.ESTUDIANTE), async (req, res) => {
  const id = idParam(req);
  const { motivacion } = postulacionSchema.parse(req.body ?? {});
  const postulacion = await apply(id, req.user, motivacion);
  res.status(201).json({ data: postulacion });
});

export default router;