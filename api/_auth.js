import crypto from 'crypto';

const ALLOWED_ORIGINS = [
  'https://ecosdelinterior.vercel.app',
  'https://localhost',
  'capacitor://localhost',
  'http://localhost:3000',
  'http://127.0.0.1:5500'
];

function esOrigenPermitido(url) {
  if (!url) return false;
  if (ALLOWED_ORIGINS.some(allowed => url.startsWith(allowed))) return true;
  return /^https:\/\/ecosdelinterior[a-z0-9-]*\.vercel\.app(\/|$)/.test(url);
}

export function configurarCORS(request, response) {
  const origin = request.headers.origin || '';
  if (esOrigenPermitido(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
  }
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
}

export function validarOrigen(request) {
  const origin = request.headers.origin || '';
  const referer = request.headers.referer || '';
  return esOrigenPermitido(origin) || esOrigenPermitido(referer);
}

export function compararSeguro(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function generarTokenAdmin(expira, secret) {
  const payload = `admin:${expira}`;
  const firma = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return Buffer.from(`${payload}:${firma}`).toString('base64');
}

export function verificarTokenAdmin(authHeader) {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || !authHeader || !authHeader.startsWith('Bearer ')) return false;

  try {
    const token = authHeader.slice(7).trim();
    const decoded = Buffer.from(token, 'base64').toString('utf8');
    const partes = decoded.split(':');
    if (partes.length !== 3 || partes[0] !== 'admin') return false;

    const expira = Number(partes[1]);
    const firmaRecibida = partes[2];
    if (!Number.isFinite(expira) || Date.now() > expira) return false;

    const payload = `admin:${expira}`;
    const firmaEsperada = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return compararSeguro(firmaRecibida, firmaEsperada);
  } catch {
    return false;
  }
}

export function escaparHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }[c]));
}
