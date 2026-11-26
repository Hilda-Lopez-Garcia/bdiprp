import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import {
  ROL_LABELS,
  ESTADO_LABELS,
  TIPO_LABELS,
  ESTADO_POSTULACION_LABELS,
  ACCION_LABELS,
  CARRERAS,
  DEPARTAMENTOS,
  AREAS,
  MAX_ESTUDIANTES_POR_PROYECTO,
  periodoActual,
} from '../domain/constants.js';

const router = Router();

// Catálogos públicos que el frontend usa para etiquetas y formularios.
router.get('/', (_req, res) => {
  res.json({
    data: {
      roles: ROL_LABELS,
      estados: ESTADO_LABELS,
      tipos: TIPO_LABELS,
      estadosPostulacion: ESTADO_POSTULACION_LABELS,
      acciones: ACCION_LABELS,
      carreras: CARRERAS,
      departamentos: DEPARTAMENTOS,
      areas: AREAS,
      maxEstudiantes: MAX_ESTUDIANTES_POR_PROYECTO,
      periodoActual: periodoActual(),
    },
  });
});

router.get('/docentes', requireAuth, async (_req, res) => {
  const docentes = await prisma.user.findMany({
    where: { rol: 'docente' },
    select: { id: true, nombre: true, departamento: true },
    orderBy: { nombre: 'asc' },
  });
  res.json({ data: docentes });
});

export default router;
