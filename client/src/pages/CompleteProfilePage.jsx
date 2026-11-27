import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ErrorMessage, Spinner } from '../components/Feedback.jsx';
import { homePath } from '../navigation.js';

/** Primer ingreso de un estudiante creado con Microsoft: elige su carrera (una sola vez). */
export default function CompleteProfilePage() {
  const { user, setUser, logout } = useAuth();
  const meta = useMeta();
  const navigate = useNavigate();
  const [carrera, setCarrera] = useState('');
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);

  if (!user) return <Navigate to="/login" replace />;
  if (user.rol !== 'estudiante' || user.carrera) return <Navigate to={homePath(user.rol)} replace />;

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const u = await api('/auth/me/carrera', { method: 'PATCH', body: { carrera } });
      setUser(u);
      navigate(homePath(u.rol), { replace: true });
    } catch (err) {
      setError(err);
      setGuardando(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-start justify-center bg-slate-50 px-4 py-12 sm:items-center">
      <form onSubmit={guardar} className="card w-full max-w-md p-6 sm:p-8">
        <p className="text-sm font-medium text-brand-700">Bienvenido, {user.nombre}</p>
        <h1 className="mt-1 text-2xl font-bold">Completa tu perfil</h1>
        <p className="mt-2 text-sm text-slate-600">
          Elige tu carrera para ver los proyectos de residencia dirigidos a ti. Solo se registra una vez; si te
          equivocas, tu jefatura puede corregirla.
        </p>

        <div className="mt-6">
          <label htmlFor="carrera" className="label">Carrera</label>
          <select id="carrera" required className="input" value={carrera} onChange={(e) => setCarrera(e.target.value)}>
            <option value="">Selecciona tu carrera…</option>
            {meta.carreras.map((c) => <option key={c}>{c}</option>)}
          </select>
          {user.matricula && <p className="mt-1.5 text-xs text-slate-500">Matrícula: {user.matricula}</p>}
        </div>

        <div className="mt-4"><ErrorMessage error={error} /></div>

        <button type="submit" className="btn btn-primary mt-4 w-full" disabled={!carrera || guardando}>
          {guardando && <Spinner className="size-4" />}
          Guardar y continuar
        </button>
        <button type="button" onClick={logout} className="mt-3 w-full text-center text-sm text-slate-600 hover:underline">
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
