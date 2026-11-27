import '../config/env.js';

const URL_BREVO = 'https://api.brevo.com/v3/smtp/email';

// Envía un correo por la API de Brevo. Nunca lanza error: si falla, devuelve false.
export async function enviarCorreo({ para, asunto, texto }) {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    console.log('[correo] Sin BREVO_API_KEY. No se envia: ' + asunto);
    return false;
  }
  try {
    const res = await fetch(URL_BREVO, {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify({
        sender: {
          name: process.env.MAIL_FROM_NAME || 'Banco de Proyectos ITSAL',
          email: process.env.MAIL_FROM,
        },
        to: [{ email: para }],
        subject: asunto,
        textContent: texto,
      }),
    });
    if (!res.ok) {
      const detalle = await res.text();
      console.error('[correo] Brevo respondio ' + res.status + ': ' + detalle);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[correo] Error de red: ' + err.message);
    return false;
  }
}