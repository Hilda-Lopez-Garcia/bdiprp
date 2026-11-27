import { Router } from 'express';
import { prisma } from '../db.js';
import { env, microsoftConfig } from '../config/env.js';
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
import { DEMO_ACCOUNTS } from '../domain/demoAccounts.js';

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
      dominioInstitucional: env.dominioInstitucional,
      // Solo en modo demo se envían las cuentas de acceso rápido.
      cuentasDemo: env.demoMode ? DEMO_ACCOUNTS : null,
      // El botón "Iniciar sesión con Microsoft" solo aparece si está configurado.
      loginMicrosoft: microsoftConfig().habilitado,
    },
  });
});

router.get('/docentes', requireAuth, async (_req, res) => {
  const docentes = await prisma.user.findMany({
    where: { rol: 'docente' },
    select: { id: true, nombre: true, departamento: true, carrera: true },
    orderBy: { nombre: 'asc' },
  });
  res.json({ data: docentes });
});

export default router;
