import { Router } from 'express';
import '../config/env.js';
import { prisma } from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { ROLES_STAFF, ESTADOS as E } from '../domain/constants.js';
import { HttpError } from '../utils/httpError.js';
import { obtenerOCrearConstancia } from '../services/certificates.js';
import { generarConstanciaPdf } from '../services/certificatePdf.js';

const router = Router();

const baseUrl = () => (process.env.PUBLIC_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const ESTADOS_CON_CONSTANCIA = [E.ASIGNADO, E.CANALIZADO];

const incluir = {
  asesorAsignado: true,
  postulaciones: {
    where: { estado: 'aceptada' },
    include: { estudiante: { select: { id: true, nombre: true, carrera: true } } },
  },
};

// Pública: verificación del código del QR.
router.get('/verificar/:codigo', async (req, res) => {
  const codigo = String(req.params.codigo || '').trim().toUpperCase();
  const c = await prisma.certificate.findUnique({
    where: { codigo },
    include: { project: { include: incluir } },
  });
  if (!c) throw new HttpError(404, 'Constancia no encontrada. Revisa el código.');
  const p = c.project;
  res.json({
    data: {
      valida: true,
      codigo: c.codigo,
      emitidaEn: c.emitidaEn,
      folio: p.folio,
      titulo: p.titulo,
      tipo: p.tipo,
      origen: p.tipo === 'externo' ? p.organismo : p.departamento,
      periodo: p.periodo,
      asesor: p.asesorAsignado ? p.asesorAsignado.nombre : null,
      estudiantes: p.postulaciones.map((a) => a.estudiante.nombre),
    },
  });
});

// Con sesión: descarga del PDF.
router.get('/proyecto/:id', requireAuth, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, 'Identificador no válido.');
  const proyecto = await prisma.project.findUnique({ where: { id }, include: incluir });
  if (!proyecto) throw new HttpError(404, 'Proyecto no encontrado.');

  const u = req.user;
  const permitido =
    ROLES_STAFF.includes(u.rol) ||
    proyecto.creadoPorId === u.id ||
    proyecto.asesorAsignadoId === u.id ||
    proyecto.postulaciones.some((a) => a.estudianteId === u.id);
  if (!permitido) throw new HttpError(404, 'Proyecto no encontrado.');
  if (!ESTADOS_CON_CONSTANCIA.includes(proyecto.estado)) {
    throw new HttpError(409, 'La constancia se emite cuando el proyecto ya tiene estudiantes asignados.');
  }

  const constancia = await obtenerOCrearConstancia(proyecto.id);
  const pdf = await generarConstanciaPdf({
    proyecto,
    constancia,
    urlVerificacion: baseUrl() + '/verificar/' + constancia.codigo,
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="constancia-' + proyecto.folio + '.pdf"');
  res.send(pdf);
});

export default router;