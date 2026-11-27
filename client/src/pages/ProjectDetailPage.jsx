import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { api, descargarArchivo } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { ActionsPanel } from '../components/ActionsPanel.jsx';
import { ErrorMessage, FullPageLoader, Spinner } from '../components/Feedback.jsx';

const SECCIONES = [
  ['objetivo', 'Objetivo general'],
  ['planteamiento', 'Planteamiento del problema'],
  ['justificacion', 'Justificación'],
  ['alcances', 'Alcances'],
  ['limitaciones', 'Limitaciones'],
  ['actividades', 'Actividades principales'],
  ['resultadosEsperados', 'Resultados esperados'],
];

const fecha = (iso) =>
  new Date(iso).toLocaleString('es-MX', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ProjectDetailPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const meta = useMeta();
  const { data: p, error, loading, reload, setData } = useApi('/projects/' + id);
  const [aviso, setAviso] = useState(location.state?.mensaje ?? null);

  if (loading && !p) return <FullPageLoader />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  const actualizar = (nuevo) => {
    setData(nuevo);
    setAviso('Listo. Estado actual: ' + meta.estados[nuevo.estado] + '.');
  };

  return (
    <div>
      <button type="button" onClick={() => (window.history.length > 1 ? navigate(-1) : navigate('/'))}
        className="text-sm font-medium text-brand-700 hover:underline">
        ← Volver
      </button>

      {aviso && (
        <div role="status" className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          <span>{aviso}</span>
          <button type="button" onClick={() => setAviso(null)} className="font-semibold" aria-label="Cerrar aviso">×</button>
        </div>
      )}

      <header className="mt-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-slate-500">{p.folio}</span>
          <StatusBadge estado={p.estado} />
          {p.tipo === 'externo' && p.estado === 'registrado' && (
            <>
              <Chip ok={p.revisadoVinculacion}>Vinculación</Chip>
              <Chip ok={p.validadoDivision}>División de Estudios</Chip>
            </>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{p.titulo}</h1>
        <p className="mt-1 text-slate-600">
          {p.tipo === 'externo' ? p.organismo : p.departamento} · Registrado por {p.creadoPor?.nombre}
        </p>
        {p.puedeEditar && (
          <Link to={'/proyectos/' + p.id + '/editar'} className="btn btn-secondary mt-4">Editar proyecto</Link>
        )}
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="card divide-y divide-slate-100">
            {SECCIONES.map(([campo, titulo]) => (
              <div key={campo} className="p-5">
                <h2 className="text-sm font-semibold text-slate-900">{titulo}</h2>
                <p className="mt-1 text-sm whitespace-pre-line text-slate-700">{p[campo]}</p>
              </div>
            ))}
          </section>

          {p.postulaciones.length > 0 && <Postulaciones project={p} />}
          {p.revisiones.length > 0 && <Historial revisiones={p.revisiones} />}
        </div>

        <aside className="order-first space-y-6 lg:order-none lg:sticky lg:top-24 lg:self-start">
          {(p.puedePostularse || p.miPostulacion) && <Postularme project={p} onDone={reload} />}
          {!p.miPostulacion && p.motivoNoPostulable && <NoPostulable project={p} />}
          <ActionsPanel project={p} onUpdated={actualizar} />
          <BotonConstancia project={p} />

          <section className="card p-5">
            <h2 className="font-semibold">Ficha del proyecto</h2>
            <dl className="mt-3 space-y-3 text-sm">
              <Dato label="Tipo">{meta.tipos[p.tipo]}</Dato>
              <Dato label="Área">{p.area}</Dato>
              <Dato label="Periodo">{p.periodo}</Dato>
              <Dato label="Plazas">
                {p.plazasDisponibles} disponibles de {p.numEstudiantes}
              </Dato>
              <Dato label="Carreras">{p.carrerasObjetivo.join(', ')}</Dato>
              <Dato label="Perfil requerido">{p.perfilRequerido}</Dato>
              <Dato label="Asesor propuesto">{p.asesorPropuesto?.nombre ?? 'Sin propuesta'}</Dato>
              {p.asesorAsignado && <Dato label="Asesor asignado">{p.asesorAsignado.nombre}</Dato>}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Chip({ ok, children }) {
  const clases = ok ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600';
  return (
    <span className={'rounded-full px-2.5 py-0.5 text-xs font-medium ' + clases}>
      {ok ? '✓' : '○'} {children}
    </span>
  );
}

function Dato({ label, children }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-slate-900">{children}</dd>
    </div>
  );
}

function NoPostulable({ project }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) {
    return (
      <section className="card border-brand-200 p-5">
        <h2 className="font-semibold">¿Te interesa este proyecto?</h2>
        <p className="mt-1 text-sm text-slate-600">
          Inicia sesión con tu matrícula y NIP para postularte. Está dirigido a: {project.carrerasObjetivo.join(', ')}.
        </p>
        <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary mt-4 w-full">
          Iniciar sesión para postularme
        </Link>
      </section>
    );
  }
  return (
    <section className="card p-5">
      <h2 className="font-semibold">No puedes postularte</h2>
      <p className="mt-1 text-sm text-slate-600">{project.motivoNoPostulable}</p>
    </section>
  );
}

function Postularme({ project, onDone }) {
  const [motivacion, setMotivacion] = useState('');
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [redactando, setRedactando] = useState(false);

  if (project.miPostulacion) {
    return (
      <section className="card p-5">
        <h2 className="font-semibold">Tu postulación</h2>
        <div className="mt-2"><StatusBadge estado={project.miPostulacion.estado} tipo="postulacion" /></div>
        <p className="mt-2 text-sm text-slate-600">
          {project.miPostulacion.estado === 'aceptada'
            ? 'Fuiste asignado a este proyecto. Tu asesor se pondrá en contacto contigo.'
            : project.miPostulacion.estado === 'rechazada'
              ? 'En esta ocasión no fuiste seleccionado. Revisa otros proyectos del catálogo.'
              : 'La jefatura revisará las postulaciones en la reunión de academia.'}
        </p>
        <Link to="/mis-postulaciones" className="mt-3 inline-block text-sm font-medium text-brand-700 hover:underline">
          Ver mis postulaciones
        </Link>
      </section>
    );
  }

  async function sugerir() {
    setError(null);
    setRedactando(true);
    try {
      const r = await api('/ai/motivacion', { method: 'POST', body: { projectId: project.id } });
      setMotivacion(r.texto);
    } catch (err) {
      setError(err);
    } finally {
      setRedactando(false);
    }
  }

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await api('/projects/' + project.id + '/applications', { method: 'POST', body: { motivacion } });
      onDone();
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="card space-y-3 border-brand-200 p-5">
      <h2 className="font-semibold">Postularme a este proyecto</h2>
      <div>
        <label htmlFor="motivacion" className="label">¿Por qué te interesa? (opcional)</label>
        <button type="button" className="btn btn-secondary mt-2 mb-2 w-full" onClick={sugerir} disabled={redactando}>
          {redactando && <Spinner className="size-4" />}
          Redactar con IA
        </button>
        <textarea id="motivacion" rows={4} className="input" value={motivacion} maxLength={1000}
          onChange={(e) => setMotivacion(e.target.value)} placeholder="Experiencia o conocimientos relacionados." />
      </div>
      <ErrorMessage error={error} />
      <button type="submit" className="btn btn-primary w-full" disabled={enviando}>
        {enviando && <Spinner className="size-4" />}
        Enviar postulación
      </button>
    </form>
  );
}

function Postulaciones({ project }) {
  return (
    <section className="card">
      <h2 className="border-b border-slate-100 p-5 font-semibold">
        Postulaciones ({project.postulaciones.length})
      </h2>
      <ul className="divide-y divide-slate-100">
        {project.postulaciones.map((a) => (
          <li key={a.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-medium text-slate-900">{a.estudiante.nombre}</p>
                <p className="text-sm text-slate-600">{a.estudiante.carrera}</p>
              </div>
              <StatusBadge estado={a.estado} tipo="postulacion" />
            </div>
            {a.estudiante.perfil && <p className="mt-2 text-sm text-slate-700"><span className="text-slate-500">Perfil:</span> {a.estudiante.perfil}</p>}
            {a.motivacion && <p className="mt-1 text-sm text-slate-700 italic">“{a.motivacion}”</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Historial({ revisiones }) {
  const meta = useMeta();
  return (
    <section className="card p-5">
      <h2 className="font-semibold">Historial de revisiones</h2>
      <ol className="mt-4 space-y-5 border-l-2 border-slate-200 pl-5">
        {[...revisiones].reverse().map((r) => (
          <li key={r.id} className="relative">
            <span className="absolute top-1.5 -left-[27px] size-3 rounded-full border-2 border-white bg-brand-500" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-900">{meta.acciones[r.accion] ?? r.accion}</p>
            <p className="text-xs text-slate-500">
              {r.autor.nombre} · {meta.roles[r.autor.rol]} · {fecha(r.createdAt)}
            </p>
            {r.estadoAnterior && r.estadoAnterior !== r.estadoNuevo && (
              <p className="mt-1 text-xs text-slate-600">
                {meta.estados[r.estadoAnterior]} → {meta.estados[r.estadoNuevo]}
              </p>
            )}
            {r.observaciones && (
              <p className="mt-1.5 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">{r.observaciones}</p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function BotonConstancia({ project }) {
  const { user } = useAuth();
  const [error, setError] = useState(null);
  const [bajando, setBajando] = useState(false);

  const visible =
    user &&
    ['asignado', 'canalizado'].includes(project.estado) &&
    (user.rol !== 'estudiante' || project.miPostulacion?.estado === 'aceptada');
  if (!visible) return null;

  async function bajar() {
    setError(null);
    setBajando(true);
    try {
      await descargarArchivo('/constancias/proyecto/' + project.id, 'constancia-' + project.folio + '.pdf');
    } catch (err) {
      setError(err);
    } finally {
      setBajando(false);
    }
  }

  return (
    <section className="card border-emerald-200 p-5">
      <h2 className="font-semibold">Constancia de asignación</h2>
      <p className="mt-1 text-sm text-slate-600">PDF con folio único y código QR de verificación.</p>
      <ErrorMessage error={error} />
      <button type="button" className="btn btn-primary mt-3 w-full" onClick={bajar} disabled={bajando}>
        {bajando && <Spinner className="size-4" />}
        Descargar constancia
      </button>
    </section>
  );
}