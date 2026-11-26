import { Router } from 'express';
import { prisma } from '../db.js';
import { optionalAuth } from '../middleware/auth.js';
import { ESTADOS as E, ROLES as R, TIPOS } from '../domain/constants.js';
import { serializeProject } from '../services/projectSerializer.js';

// Catálogo público: cualquiera ve los proyectos publicados.
const router = Router();
router.use(optionalAuth);

const texto = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);

// Catálogo de proyectos publicados. Filtros: q, carrera, departamento, area, tipo, organismo.
// Un estudiante solo recibe los proyectos dirigidos a su carrera (se ignora ?carrera).
router.get('/', async (req, res) => {
  const esEstudiante = req.user?.rol === R.ESTUDIANTE;
  const q = texto(req.query.q);
  const carrera = esEstudiante ? (req.user.carrera ?? '__sin_carrera__') : texto(req.query.carrera);
  const departamento = texto(req.query.departamento);
  const area = texto(req.query.area);
  const tipo = Object.values(TIPOS).includes(req.query.tipo) ? req.query.tipo : null;
  const organismo = texto(req.query.organismo);

  const where = { estado: E.PUBLICADO, AND: [] };
  if (carrera) where.AND.push({ carrerasObjetivo: { contains: JSON.stringify(carrera) } });
  if (departamento) where.AND.push({ departamento });
  if (area) where.AND.push({ area });
  if (tipo) where.AND.push({ tipo });
  if (organismo) where.AND.push({ organismo: { contains: organismo } });
  if (q) {
    where.AND.push({
      OR: [
        { titulo: { contains: q } },
        { perfilRequerido: { contains: q } },
        { objetivo: { contains: q } },
        { organismo: { contains: q } },
      ],
    });
  }

  const proyectos = await prisma.project.findMany({
    where,
    include: {
      creadoPor: true,
      asesorPropuesto: true,
      postulaciones: { select: { estado: true, estudianteId: true } },
      _count: { select: { postulaciones: true } },
    },
    orderBy: { updatedAt: 'desc' },
  });

  res.json({
    data: proyectos.map(({ postulaciones, ...p }) => ({
      ...serializeProject({ ...p, postulaciones }),
      yaPostulado: esEstudiante && postulaciones.some((a) => a.estudianteId === req.user.id),
    })),
  });
});

export default router;
