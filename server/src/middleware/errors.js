import { ZodError } from 'zod';
import { HttpError } from '../utils/httpError.js';

export function notFoundApi(_req, _res, next) {
  next(new HttpError(404, 'Ruta no encontrada.'));
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => ({ campo: i.path.join('.'), mensaje: i.message }));
    return res.status(400).json({
      error: { message: details[0]?.mensaje || 'Revisa los datos enviados.', details },
    });
  }
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }
  if (err?.code === 'P2002') {
    return res.status(409).json({ error: { message: 'Ese registro ya existe.' } });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'El cuerpo de la petición no es JSON válido.' } });
  }
  console.error(err);
  return res.status(500).json({ error: { message: 'Ocurrió un error en el servidor.' } });
}
