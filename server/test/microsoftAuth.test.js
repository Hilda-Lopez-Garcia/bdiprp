// Pruebas de "Iniciar sesión con Microsoft" sin red ni base de datos:
// se usa una configuración falsa (el .env real no se modifica ni se lee aquí).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

const FALSO = {
  MS_CLIENT_ID: '00000000-0000-0000-0000-000000000000',
  MS_CLIENT_SECRET: 'secreto-de-prueba',
  MS_TENANT: '11111111-1111-1111-1111-111111111111',
  MS_REDIRECT_URI: 'http://localhost/api/auth/microsoft/callback',
  ALLOWED_EMAIL_DOMAIN: 'salinacruz.tecnm.mx',
};
// Antes de importar la app: dotenv no sobrescribe variables ya definidas.
Object.assign(process.env, FALSO);

const {
  canjearCodigo,
  correoDeClaims,
  destinoSeguro,
  dominioPermitido,
  firmarEstado,
  iniciarLogin,
  leerCookie,
  leerEstado,
  matriculaDeCorreo,
  usarRedSimuladaParaPruebas,
} = await import('../src/services/microsoftAuth.js');
const { createApp } = await import('../src/app.js');

const DOM = 'salinacruz.tecnm.mx';

test('correo del id_token: email, luego preferred_username', () => {
  assert.equal(correoDeClaims({ email: 'A@B.mx', preferred_username: 'x@y.mx' }), 'a@b.mx');
  assert.equal(correoDeClaims({ preferred_username: 'L231020101@SalinaCruz.TecNM.mx' }), 'l231020101@salinacruz.tecnm.mx');
  assert.equal(correoDeClaims({}), '');
});

test('solo se acepta el dominio permitido (exacto, sin subdominios falsos)', () => {
  assert.equal(dominioPermitido('l231020101@salinacruz.tecnm.mx', DOM), true);
  assert.equal(dominioPermitido('alguien@gmail.com', DOM), false);
  assert.equal(dominioPermitido('x@evil-salinacruz.tecnm.mx', DOM), false);
  assert.equal(dominioPermitido('x@salinacruz.tecnm.mx.evil.com', DOM), false);
  assert.equal(dominioPermitido('x@salinacruz.tecnm.mx', ''), false);
});

test('matrícula solo para correos de alumno', () => {
  assert.equal(matriculaDeCorreo('L231020101@salinacruz.tecnm.mx', DOM), 'L231020101');
  assert.equal(matriculaDeCorreo('l231020101@salinacruz.tecnm.mx', DOM), 'L231020101');
  assert.equal(matriculaDeCorreo('alfonso.escobar@salinacruz.tecnm.mx', DOM), null);
  assert.equal(matriculaDeCorreo('L231020101@gmail.com', DOM), null);
});

test('destino tras login: solo rutas internas', () => {
  assert.equal(destinoSeguro('/proyectos/3'), '/proyectos/3');
  assert.equal(destinoSeguro('https://evil.com'), null);
  assert.equal(destinoSeguro('//evil.com'), null);
  assert.equal(destinoSeguro('/\\evil.com'), null);
  assert.equal(destinoSeguro(undefined), null);
});

test('cookie de estado: válida, alterada y expirada', (t) => {
  const valor = firmarEstado({ state: 's1', nonce: 'n1', verifier: 'v1', from: null });
  assert.equal(leerEstado(valor).state, 's1');
  assert.equal(leerEstado(valor.slice(0, -3) + 'abc'), null);
  assert.equal(leerEstado(null), null);
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() + 11 * 60 * 1000 });
  assert.equal(leerEstado(valor), null);
});

test('leerCookie', () => {
  const req = { headers: { cookie: 'a=1; ms_oauth=abc%3D; b=2' } };
  assert.equal(leerCookie(req, 'ms_oauth'), 'abc=');
  assert.equal(leerCookie(req, 'otra'), null);
  assert.equal(leerCookie({ headers: {} }, 'ms_oauth'), null);
});

// ---------- Canje del código con un Entra ID simulado (sin red) ----------

const b64url = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

/**
 * Red simulada para MSAL: responde el descubrimiento de la autoridad y el
 * endpoint de tokens con un id_token cuyo nonce se controla desde la prueba.
 */
function entraSimulado() {
  const tenant = FALSO.MS_TENANT;
  const host = 'https://login.microsoftonline.com';
  const red = {
    nonceDelToken: undefined,
    async sendGetRequestAsync(url) {
      if (url.includes('/discovery/instance')) {
        return {
          status: 200, headers: {},
          body: {
            tenant_discovery_endpoint: `${host}/${tenant}/v2.0/.well-known/openid-configuration`,
            metadata: [{ preferred_network: 'login.microsoftonline.com', preferred_cache: 'login.windows.net', aliases: ['login.microsoftonline.com', 'login.windows.net'] }],
          },
        };
      }
      if (url.includes('openid-configuration')) {
        return {
          status: 200, headers: {},
          body: {
            authorization_endpoint: `${host}/${tenant}/oauth2/v2.0/authorize`,
            token_endpoint: `${host}/${tenant}/oauth2/v2.0/token`,
            end_session_endpoint: `${host}/${tenant}/oauth2/v2.0/logout`,
            issuer: `${host}/${tenant}/v2.0`,
            jwks_uri: `${host}/${tenant}/discovery/v2.0/keys`,
          },
        };
      }
      throw new Error(`GET inesperado en la prueba: ${url}`);
    },
    async sendPostRequestAsync(url) {
      if (!url.includes('/oauth2/v2.0/token')) throw new Error(`POST inesperado en la prueba: ${url}`);
      const ahora = Math.floor(Date.now() / 1000);
      const claims = {
        aud: FALSO.MS_CLIENT_ID, iss: `${host}/${tenant}/v2.0`, tid: tenant, ver: '2.0',
        oid: '22222222-2222-2222-2222-222222222222', sub: 'sujeto-de-prueba',
        preferred_username: 'L231020101@salinacruz.tecnm.mx', name: 'Alumna de Prueba',
        iat: ahora, nbf: ahora, exp: ahora + 3600,
        ...(red.nonceDelToken !== undefined ? { nonce: red.nonceDelToken } : {}),
      };
      return {
        status: 200, headers: {},
        body: {
          token_type: 'Bearer', scope: 'openid profile email', expires_in: 3600, ext_expires_in: 3600,
          access_token: 'token-de-acceso-falso',
          id_token: `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url(claims)}.`,
          client_info: b64url({ uid: claims.oid, utid: tenant }),
        },
      };
    },
  };
  return red;
}

/** Inicia el login como lo haría la ruta y devuelve el nonce enviado y el estado leído de la cookie. */
async function iniciarComoNavegador() {
  const { url, cookie } = await iniciarLogin('/proyectos/1');
  const nonceEnviado = new URL(url).searchParams.get('nonce');
  // Ida y vuelta como cookie real: Express la codifica y el callback la lee.
  const estado = leerEstado(leerCookie({ headers: { cookie: `ms_oauth=${encodeURIComponent(cookie)}` } }, 'ms_oauth'));
  return { nonceEnviado, estado };
}

test('el nonce de la URL es el mismo que se guarda en la cookie', async () => {
  usarRedSimuladaParaPruebas(entraSimulado());
  const { nonceEnviado, estado } = await iniciarComoNavegador();
  assert.ok(nonceEnviado);
  assert.equal(estado.nonce, nonceEnviado);
});

test('canje exitoso cuando el id_token trae el nonce enviado (regresión nonce_mismatch)', async () => {
  const red = entraSimulado();
  usarRedSimuladaParaPruebas(red);
  const { nonceEnviado, estado } = await iniciarComoNavegador();
  red.nonceDelToken = nonceEnviado;
  const r = await canjearCodigo('codigo-de-prueba', estado);
  assert.equal(r.email, 'l231020101@salinacruz.tecnm.mx');
  assert.equal(r.nombre, 'Alumna de Prueba');
});

test('se rechaza un id_token con otro nonce', async () => {
  const red = entraSimulado();
  usarRedSimuladaParaPruebas(red);
  const { estado } = await iniciarComoNavegador();
  red.nonceDelToken = 'otro-nonce-que-no-se-envio';
  await assert.rejects(canjearCodigo('codigo-de-prueba', estado), (e) => e.errorCode === 'nonce_mismatch');
});

test('se rechaza un id_token sin nonce', async () => {
  const red = entraSimulado();
  usarRedSimuladaParaPruebas(red);
  const { estado } = await iniciarComoNavegador();
  red.nonceDelToken = undefined;
  await assert.rejects(canjearCodigo('codigo-de-prueba', estado), (e) => e.errorCode === 'nonce_mismatch');
});

test('se rechaza un estado sin nonce (no se desactiva la validación)', async () => {
  usarRedSimuladaParaPruebas(entraSimulado());
  await assert.rejects(canjearCodigo('codigo-de-prueba', { state: 's', verifier: 'v' }));
});

// ---------- Rutas (sin red: fallan antes de llamar a Microsoft) ----------

let server;
let base;
before(async () => {
  server = createApp().listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
});
after(() => server.close());

const get = (path, headers = {}) => fetch(base + path, { redirect: 'manual', headers });
const errorDe = (res) => new URL(res.headers.get('location')).searchParams.get('error');

test('meta anuncia el botón solo con la configuración completa', async () => {
  assert.equal((await (await get('/meta')).json()).data.loginMicrosoft, true);
  const guardado = process.env.MS_CLIENT_SECRET;
  process.env.MS_CLIENT_SECRET = '';
  try {
    assert.equal((await (await get('/meta')).json()).data.loginMicrosoft, false);
    assert.equal((await get('/auth/microsoft')).status, 404);
    assert.equal(errorDe(await get('/auth/microsoft/callback?code=x&state=y')), 'microsoft_no_configurado');
  } finally {
    process.env.MS_CLIENT_SECRET = guardado;
  }
});

test('callback sin cookie de estado → sesion_expirada', async () => {
  const res = await get('/auth/microsoft/callback?code=abc&state=xyz');
  assert.equal(res.status, 302);
  assert.equal(errorDe(res), 'sesion_expirada');
});

test('callback con state distinto al de la cookie → sesion_expirada', async () => {
  const cookie = firmarEstado({ state: 'correcto', nonce: 'n', verifier: 'v', from: null });
  const res = await get('/auth/microsoft/callback?code=abc&state=otro', { cookie: `ms_oauth=${cookie}` });
  assert.equal(errorDe(res), 'sesion_expirada');
  assert.match(res.headers.get('set-cookie') ?? '', /ms_oauth=;/); // la cookie se borra
});

test('usuario cancela en Microsoft → microsoft_cancelado', async () => {
  const res = await get('/auth/microsoft/callback?error=access_denied&state=x');
  assert.equal(errorDe(res), 'microsoft_cancelado');
});

test('completar carrera exige sesión', async () => {
  const res = await fetch(`${base}/auth/me/carrera`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ carrera: 'TICS' }),
  });
  assert.equal(res.status, 401);
});
