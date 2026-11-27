import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db.js';
import { env, microsoftConfig } from '../config/env.js';
import { CARRERAS, ROLES } from '../domain/constants.js';
import {
  COOKIE_MAX_AGE_MS,
  COOKIE_PATH,
  COOKIE_STATE,
  canjearCodigo,
  dominioPermitido,
  hashInutilizable,
  iniciarLogin,
  leerCookie,
  leerEstado,
  matriculaDeCorreo,
} from '../services/microsoftAuth.js';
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

// ---------- Completar perfil: el estudiante elige su carrera una sola vez ----------

const carreraSchema = z.object({
  carrera: z.enum(CARRERAS, { message: 'Selecciona una carrera válida.' }),
});

router.patch('/me/carrera', requireAuth, async (req, res) => {
  if (req.user.rol !== ROLES.ESTUDIANTE) {
    throw new HttpError(403, 'Solo los estudiantes registran su carrera.');
  }
  const { carrera } = carreraSchema.parse(req.body ?? {});
  // updateMany con carrera: null evita sobrescribir si dos peticiones llegan juntas.
  const { count } = await prisma.user.updateMany({
    where: { id: req.user.id, carrera: null },
    data: { carrera },
  });
  if (count === 0) {
    throw new HttpError(409, 'Tu carrera ya está registrada. Si es incorrecta, pide el cambio a tu jefatura.');
  }
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  res.json({ data: publicUser(user) });
});

// ---------- Iniciar sesión con Microsoft (Entra ID) ----------

const opcionesCookie = (req) => ({
  httpOnly: true,
  sameSite: 'lax', // Microsoft regresa con un GET de nivel superior: la cookie viaja
  secure: req.secure,
  path: COOKIE_PATH,
});

router.get('/microsoft', async (req, res) => {
  if (!microsoftConfig().habilitado) {
    throw new HttpError(404, 'El inicio de sesión con Microsoft no está configurado.');
  }
  const { url, cookie } = await iniciarLogin(req.query.from);
  res.cookie(COOKIE_STATE, cookie, { ...opcionesCookie(req), maxAge: COOKIE_MAX_AGE_MS });
  res.redirect(url);
});

router.get('/microsoft/callback', async (req, res) => {
  const cfg = microsoftConfig();
  const fallo = (codigo) => res.redirect(`${env.clientUrl}/login?error=${codigo}`);
  if (!cfg.habilitado) return fallo('microsoft_no_configurado');

  // La cookie de estado se usa una sola vez.
  const estado = leerEstado(leerCookie(req, COOKIE_STATE));
  res.clearCookie(COOKIE_STATE, opcionesCookie(req));

  if (req.query.error) {
    return fallo(req.query.error === 'access_denied' ? 'microsoft_cancelado' : 'microsoft_error');
  }
  if (!estado || typeof req.query.state !== 'string' || req.query.state !== estado.state) {
    return fallo('sesion_expirada');
  }
  if (typeof req.query.code !== 'string' || !req.query.code) return fallo('microsoft_error');

  let datos;
  try {
    datos = await canjearCodigo(req.query.code, estado);
  } catch (e) {
    console.error('[microsoft] no se pudo canjear el código:', e.errorCode || e.message);
    return fallo('microsoft_error');
  }

  const { email, nombre } = datos;
  if (!email || !dominioPermitido(email, cfg.allowedDomain)) return fallo('dominio_no_permitido');

  let user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    // Solo los correos de alumno (L+matrícula@dominio) se dan de alta solos.
    const matricula = matriculaDeCorreo(email, cfg.allowedDomain);
    if (!matricula) return fallo('no_registrado');
    user =
      (await prisma.user.findUnique({ where: { matricula } })) ??
      (await prisma.user.create({
        data: {
          nombre: nombre || matricula,
          email,
          matricula,
          rol: ROLES.ESTUDIANTE,
          passwordHash: await hashInutilizable(),
        },
      }));
  }

  // Mismo JWT que el login con NIP. Va en el fragmento (#): no llega a ningún servidor.
  const fragmento = new URLSearchParams({ token: signToken(user) });
  if (estado.from) fragmento.set('from', estado.from);
  res.redirect(`${env.clientUrl}/login/microsoft#${fragmento}`);
});

export default router;
