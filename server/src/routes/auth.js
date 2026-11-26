import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env } from '../config/env.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { publicUser } from '../services/projectSerializer.js';
import {
  estaBloqueado,
  ipBloqueada,
  minutosRestantes,
  parseIdentificador,
  registrarFallo,
  registrarFalloIp,
} from '../services/credentials.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

const loginSchema = z.object({
  identificador: z.string().trim().min(1, { message: 'Escribe tu matrícula o correo.' }).max(200),
  credencial: z.string().min(1, { message: 'Escribe tu NIP o contraseña.' }).max(128),
});

// Hash fijo para comparar aunque la cuenta no exista (mismo tiempo de respuesta).
const HASH_SENUELO = bcrypt.hashSync('no-es-una-credencial', 10);
const CREDENCIALES_INCORRECTAS = 'Credenciales incorrectas.';

router.post('/login', async (req, res) => {
  const { identificador, credencial } = loginSchema.parse(req.body ?? {});

  if (ipBloqueada(req.ip)) {
    throw new HttpError(429, 'Demasiados intentos fallidos desde este equipo. Espera unos minutos.');
  }

  const id = parseIdentificador(identificador, env.dominioInstitucional);
  const user = !id
    ? null
    : id.tipo === 'matricula'
      ? await prisma.user.findUnique({ where: { matricula: id.valor } })
      : await prisma.user.findUnique({ where: { email: id.valor } });

  if (user && estaBloqueado(user)) {
    throw new HttpError(
      429,
      `Cuenta bloqueada temporalmente por intentos fallidos. Intenta de nuevo en ${minutosRestantes(user)} min.`,
    );
  }

  const ok = await bcrypt.compare(credencial, user?.passwordHash ?? HASH_SENUELO);
  if (!user || !ok) {
    registrarFalloIp(req.ip);
    if (user) {
      const cambios = registrarFallo(user);
      await prisma.user.update({ where: { id: user.id }, data: cambios });
      if (cambios.bloqueadoHasta) {
        throw new HttpError(429, 'Demasiados intentos fallidos. La cuenta se bloqueó 15 minutos.');
      }
    }
    throw new HttpError(401, CREDENCIALES_INCORRECTAS);
  }

  const actualizado =
    user.intentosFallidos || user.bloqueadoHasta
      ? await prisma.user.update({ where: { id: user.id }, data: { intentosFallidos: 0, bloqueadoHasta: null } })
      : user;
  res.json({ data: { token: signToken(actualizado), user: publicUser(actualizado) } });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ data: publicUser(req.user) });
});

export default router;
