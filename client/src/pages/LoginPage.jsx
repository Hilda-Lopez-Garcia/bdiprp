import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ErrorMessage, Spinner } from '../components/Feedback.jsx';
import { homePath } from '../navigation.js';

/**
 * Las cuentas institucionales (matrícula o correo del dominio) usan NIP de 4
 * dígitos; los organismos externos usan contraseña. Misma regla que el servidor.
 */
function usaNip(identificador, dominio) {
  const v = identificador.trim().toLowerCase();
  if (!v) return true;
  if (/^l?\d{8,10}$/.test(v)) return true;
  return v.endsWith(`@${dominio}`);
}

// Errores que el servidor envía como /login?error=<código> tras el login con Microsoft.
const ERRORES_MICROSOFT = {
  dominio_no_permitido: 'Usa tu cuenta institucional de Microsoft para iniciar sesión.',
  no_registrado: 'Tu cuenta no está registrada. Solicita el alta a la jefatura de tu departamento.',
  sesion_expirada: 'El inicio de sesión tardó demasiado o se interrumpió. Inténtalo de nuevo.',
  microsoft_cancelado: 'Cancelaste el inicio de sesión con Microsoft.',
  microsoft_no_configurado: 'El inicio de sesión con Microsoft no está disponible. Usa tu matrícula y NIP.',
  microsoft_error: 'No se pudo iniciar sesión con Microsoft. Inténtalo de nuevo o usa tu matrícula y NIP.',
};

function MicrosoftLogo() {
  return (
    <svg viewBox="0 0 21 21" className="size-5" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const meta = useMeta();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [identificador, setIdentificador] = useState('');
  const [credencial, setCredencial] = useState('');
  const codigoError = params.get('error');
  const [error, setError] = useState(() =>
    codigoError ? { message: ERRORES_MICROSOFT[codigoError] ?? ERRORES_MICROSOFT.microsoft_error } : null,
  );
  const [enviando, setEnviando] = useState(false);

  const destino = (u) => location.state?.from || homePath(u.rol);
  if (user) return <Navigate to={destino(user)} replace />;

  const nip = usaNip(identificador, meta.dominioInstitucional);

  async function entrar(id, cred) {
    setError(null);
    setEnviando(true);
    try {
      const u = await login(id, cred);
      navigate(destino(u), { replace: true });
    } catch (e) {
      setError(e);
      setEnviando(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-brand-800 lg:flex-row">
      <section className="px-6 pt-10 pb-8 text-white lg:flex lg:w-1/2 lg:flex-col lg:justify-center lg:px-16">
        <p className="text-sm font-medium text-brand-200">Instituto Tecnológico de Salina Cruz</p>
        <h1 className="mt-2 max-w-lg text-3xl font-bold text-white sm:text-4xl">
          Banco Digital de Proyectos de Residencia Profesional
        </h1>
        <p className="mt-4 max-w-md text-brand-100">
          Docentes y organismos registran proyectos, las jefaturas los aprueban y los estudiantes encuentran el que
          mejor se ajusta a su perfil.
        </p>
        <Link to="/catalogo" className="mt-6 inline-block text-sm font-semibold text-white underline underline-offset-4">
          Ver el catálogo sin iniciar sesión
        </Link>
      </section>

      <section className="flex flex-1 items-start justify-center rounded-t-3xl bg-slate-50 px-4 py-8 lg:items-center lg:rounded-none">
        <div className="w-full max-w-sm">
          <h2 className="text-xl font-semibold">Iniciar sesión</h2>

          {meta.loginMicrosoft && (
            <>
              <a
                href={`/api/auth/microsoft${location.state?.from ? `?from=${encodeURIComponent(location.state.from)}` : ''}`}
                className="btn btn-secondary mt-5 w-full gap-3"
              >
                <MicrosoftLogo />
                Iniciar sesión con Microsoft
              </a>
              <div className="mt-5 flex items-center gap-3 text-xs text-slate-500">
                <span className="h-px flex-1 bg-slate-200" />
                o con tu matrícula y NIP
                <span className="h-px flex-1 bg-slate-200" />
              </div>
            </>
          )}

          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              entrar(identificador, credencial);
            }}
          >
            <div>
              <label htmlFor="identificador" className="label">Matrícula o correo</label>
              <input id="identificador" autoComplete="username" autoCapitalize="none" spellCheck={false}
                required className="input" value={identificador}
                onChange={(e) => setIdentificador(e.target.value)}
                aria-describedby="identificador-ayuda" />
              <p id="identificador-ayuda" className="mt-1 text-xs text-slate-500">
                Estudiantes: L231020101 o L231020101@{meta.dominioInstitucional}
              </p>
            </div>
            <div>
              <label htmlFor="credencial" className="label">{nip ? 'NIP (4 dígitos)' : 'Contraseña'}</label>
              {nip ? (
                <input id="credencial" key="nip" type="password" inputMode="numeric" pattern="\d{4}" maxLength={4}
                  autoComplete="current-password" required className="input tracking-[0.5em]"
                  value={credencial} onChange={(e) => setCredencial(e.target.value.replace(/\D/g, ''))} />
              ) : (
                <input id="credencial" key="password" type="password" autoComplete="current-password" required
                  className="input" value={credencial} onChange={(e) => setCredencial(e.target.value)} />
              )}
            </div>
            <ErrorMessage error={error} />
            <button type="submit" className="btn btn-primary w-full" disabled={enviando}>
              {enviando && <Spinner className="size-4" />}
              Entrar
            </button>
          </form>

          {meta.cuentasDemo && (
            <div className="mt-8">
              <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Modo demo · accesos rápidos</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {meta.cuentasDemo.map((d) => (
                  <button key={d.identificador} type="button" disabled={enviando}
                    className="btn btn-secondary justify-start px-3 py-2 text-left text-xs font-medium"
                    onClick={() => entrar(d.identificador, d.credencial)}>
                    {meta.roles[d.rol]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
