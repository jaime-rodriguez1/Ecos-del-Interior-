 import { configurarCORS, compararSeguro, generarTokenAdmin } from './_auth.js';

const intentosFallidos = new Map();
const MAX_INTENTOS = 5;
const VENTANA_MS = 5 * 60 * 1000;

export default async function handler(request, response) {
  configurarCORS(request, response);
  if (request.method === 'OPTIONS') return response.status(200).end();
  if (request.method !== 'POST') {
    return response.status(405).json({ valid: false, error: 'Método no permitido' });
  }

  const ip = (request.headers['x-forwarded-for'] || '').split(',')[0].trim() ||
             request.headers['x-real-ip'] || 'desconocida';

  const ahora = Date.now();
  const registro = intentosFallidos.get(ip) || { count: 0, firstAttempt: ahora };

  if (ahora - registro.firstAttempt > VENTANA_MS) {
    registro.count = 0;
    registro.firstAttempt = ahora;
  }

  if (registro.count >= MAX_INTENTOS) {
    const esperaSeg = Math.ceil((VENTANA_MS - (ahora - registro.firstAttempt)) / 1000);
    return response.status(429).json({
      valid: false,
      error: `Demasiados intentos. Espera ${esperaSeg} segundos.`,
      rateLimited: true
    });
  }

  const { password } = request.body || {};
  if (!password || typeof password !== 'string') {
    return response.status(400).json({ valid: false, error: 'Contraseña no válida' });
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return response.status(500).json({ valid: false, error: 'Configuración incompleta' });
  }

  await new Promise(r => setTimeout(r, 400));

  if (compararSeguro(password, adminPassword)) {
    intentosFallidos.delete(ip);
    const expira = Date.now() + (7 * 24 * 60 * 60 * 1000);
    const token = generarTokenAdmin(expira, adminPassword);
    return response.status(200).json({ valid: true, token, expira });
  }

  registro.count += 1;
  intentosFallidos.set(ip, registro);
  const restantes = Math.max(0, MAX_INTENTOS - registro.count);
  return response.status(401).json({
    valid: false,
    error: 'Contraseña incorrecta',
    intentosRestantes: restantes
  });
}
