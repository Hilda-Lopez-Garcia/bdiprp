import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES as R } from '../domain/constants.js';
import { HttpError } from '../utils/httpError.js';
import { ESTADOS_ABIERTOS } from '../services/applications.js';
import { redactarMotivacion, redactarProyecto } from '../services/ai/assistant.js';

const router = Router();
router.use(requireAuth);

router.post('/motivacion', requireRole(R.ESTUDIANTE), async (req, res) => {
  const { projectId } = z.object({ projectId: z.coerce.number().int().positive() }).parse(req.body ?? {});
  const proyecto = await prisma.project.findUnique({ where: { id: projectId } });
  if (!proyecto || !ESTADOS_ABIERTOS.includes(proyecto.estado)) {
    throw new HttpError(404, 'Proyecto no encontrado.');
  }
  const estudiante = await prisma.user.findUnique({ where: { id: req.user.id } });
  res.json({ data: await redactarMotivacion(estudiante, proyecto) });
});

router.post('/proyecto', requireRole(R.DOCENTE, R.EXTERNO), async (req, res) => {
  const datos = z
    .object({
      titulo: z.string().trim().min(5, { message: 'Escribe primero un título de al menos 5 caracteres.' }).max(200),
      area: z.string().trim().min(2, { message: 'Selecciona primero un área.' }).max(100),
      idea: z.string().trim().max(1500).optional().nullable(),
    })
    .parse(req.body ?? {});
  res.json({ data: await redactarProyecto(datos) });
});

export default router;