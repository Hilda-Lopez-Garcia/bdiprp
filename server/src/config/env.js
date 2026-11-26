import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  console.warn('[env] JWT_SECRET no está definido; se usa un valor de desarrollo.');
}

export const env = {
  port: Number(process.env.PORT) || 4000,
  jwtSecret: jwtSecret || 'solo-para-desarrollo',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  publicBaseUrl: process.env.PUBLIC_BASE_URL || 'http://localhost:5173',
  // Muestra las cuentas de demostración en el login y evita enviar correos reales.
  demoMode: process.env.DEMO_MODE === 'true',
  dominioInstitucional: (process.env.INSTITUTIONAL_DOMAIN || 'salinacruz.tecnm.mx').toLowerCase(),
  ai: {
    url: process.env.AI_PROVIDER_URL || '',
    key: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || '',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT) || 587,
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
  mailFrom: process.env.MAIL_FROM || 'Banco de Proyectos ITSAL <no-reply@itsal.test>',
};
