import { Router } from 'express';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES as R, ESTADOS as E, ESTADOS_POSTULACION as EP } from '../domain/constants.js';
import { serializeProject } from '../services/projectSerializer.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();
router.use(requireAuth, requireRole(R.ESTUDIANTE));

router.get('/mine', async (req, res) => {
  const postulaciones = await prisma.application.findMany({
    where: { estudianteId: req.user.id },
    include: { project: { include: { asesorAsignado: true, creadoPor: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json({
    data: postulaciones.map(({ project, ...a }) => ({ ...a, project: serializeProject(project) })),
  });
});

// Retirar una postulación mientras el proyecto siga publicado.
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const a = await prisma.application.findUnique({ where: { id }, include: { project: true } });
  if (!a || a.estudianteId !== req.user.id) throw new HttpError(404, 'Postulación no encontrada.');
  if (a.estado !== EP.PENDIENTE || a.project.estado !== E.PUBLICADO) {
    throw new HttpError(409, 'Ya no puedes retirar esta postulación porque el proyecto está en revisión.');
  }
  await prisma.application.delete({ where: { id } });
  res.json({ data: { id } });
});

export default router;
