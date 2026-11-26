import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { publicUser } from '../services/projectSerializer.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email({ message: 'Escribe un correo válido.' }),
  password: z.string().min(1, { message: 'Escribe tu contraseña.' }),
});

router.post('/login', async (req, res) => {
  const { email, password } = loginSchema.parse(req.body ?? {});
  const user = await prisma.user.findUnique({ where: { email } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) throw new HttpError(401, 'Correo o contraseña incorrectos.');
  res.json({ data: { token: signToken(user), user: publicUser(user) } });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ data: publicUser(req.user) });
});

export default router;
