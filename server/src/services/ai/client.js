import OpenAI from 'openai';
import '../../config/env.js';

export function iaConfigurada() {
  return Boolean(process.env.AI_API_KEY && process.env.AI_PROVIDER_URL && process.env.AI_MODEL);
}

/** Pide texto al modelo. Lanza error si tarda más de 8 s o falla. */
export async function pedirTexto(sistema, usuario) {
  const client = new OpenAI({
    apiKey: process.env.AI_API_KEY,
    baseURL: process.env.AI_PROVIDER_URL,
    timeout: 8000,
    maxRetries: 0,
  });
  const r = await client.chat.completions.create({
    model: process.env.AI_MODEL,
    temperature: 0.5,
    messages: [
      { role: 'system', content: sistema },
      { role: 'user', content: usuario },
    ],
  });
  const texto = r.choices?.[0]?.message?.content?.trim();
  if (!texto) throw new Error('Respuesta vacía de la IA.');
  return texto;
}