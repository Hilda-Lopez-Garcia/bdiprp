import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ErrorMessage, Spinner } from '../components/Feedback.jsx';
import { homePath } from '../navigation.js';

// Cuentas del seed para la demostración del hackathon.
const DEMO = [
  { email: 'estudiante@itsal.test', rol: 'estudiante' },
  { email: 'docente@itsal.test', rol: 'docente' },
  { email: 'jefatura@itsal.test', rol: 'jefatura' },
  { email: 'externo@itsal.test', rol: 'externo' },
  { email: 'vinculacion@itsal.test', rol: 'vinculacion' },
  { email: 'division@itsal.test', rol: 'division_estudios' },
];
const DEMO_PASSWORD = 'demo2026';

export default function LoginPage() {
  const { user, login } = useAuth();
  const meta = useMeta();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (user) return <Navigate to={homePath(user.rol)} replace />;

  async function entrar(correo, clave) {
    setError(null);
    setEnviando(true);
    try {
      const u = await login(correo, clave);
      navigate(location.state?.from || homePath(u.rol), { replace: true });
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
      </section>

      <section className="flex flex-1 items-start justify-center rounded-t-3xl bg-slate-50 px-4 py-8 lg:items-center lg:rounded-none">
        <div className="w-full max-w-sm">
          <h2 className="text-xl font-semibold">Iniciar sesión</h2>
          <form
            className="mt-5 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              entrar(email, password);
            }}
          >
            <div>
              <label htmlFor="email" className="label">Correo</label>
              <input id="email" type="email" autoComplete="email" required className="input"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="password" className="label">Contraseña</label>
              <input id="password" type="password" autoComplete="current-password" required className="input"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <ErrorMessage error={error} />
            <button type="submit" className="btn btn-primary w-full" disabled={enviando}>
              {enviando && <Spinner className="size-4" />}
              Entrar
            </button>
          </form>

          <div className="mt-8">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Cuentas de demostración</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {DEMO.map((d) => (
                <button key={d.email} type="button" disabled={enviando}
                  className="btn btn-secondary justify-start px-3 py-2 text-left text-xs font-medium"
                  onClick={() => entrar(d.email, DEMO_PASSWORD)}>
                  {meta.roles[d.rol]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
