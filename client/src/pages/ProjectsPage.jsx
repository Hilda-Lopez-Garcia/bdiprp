import { Link, useSearchParams } from 'react-router';
import { toQuery } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState, ErrorMessage, FullPageLoader } from '../components/Feedback.jsx';
import { esStaff, puedeRegistrar } from '../navigation.js';

export default function ProjectsPage() {
  const { user } = useAuth();
  const meta = useMeta();
  const [params, setParams] = useSearchParams();
  const estado = params.get('estado') ?? '';
  const { data, error, loading, reload } = useApi(`/projects${toQuery({ estado })}`);
  const staff = esStaff(user.rol);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{staff ? 'Bandeja de proyectos' : 'Mis proyectos'}</h1>
          <p className="mt-1 text-slate-600">
            {staff ? 'Todos los proyectos del banco y su estado en el flujo.' : 'Proyectos que registraste o en los que eres asesor.'}
          </p>
        </div>
        {puedeRegistrar(user.rol) && (
          <Link to="/proyectos/nuevo" className="btn btn-primary">Registrar proyecto</Link>
        )}
      </div>

      <div className="-mx-4 mt-5 overflow-x-auto px-4">
        <div className="flex w-max gap-2" role="tablist" aria-label="Filtrar por estado">
          {[['', 'Todos'], ...Object.entries(meta.estados)].map(([clave, etiqueta]) => (
            <button key={clave || 'todos'} type="button" role="tab" aria-selected={estado === clave}
              onClick={() => setParams(clave ? { estado: clave } : {}, { replace: true })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors ${
                estado === clave ? 'bg-brand-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}>
              {etiqueta}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5">
        {loading && !data ? (
          <FullPageLoader />
        ) : error ? (
          <ErrorMessage error={error} onRetry={reload} />
        ) : data.length === 0 ? (
          <EmptyState title="No hay proyectos en esta vista"
            action={puedeRegistrar(user.rol) && !estado && (
              <Link to="/proyectos/nuevo" className="btn btn-primary">Registrar mi primer proyecto</Link>
            )}>
            {estado ? `Ningún proyecto está en estado "${meta.estados[estado]}".` : 'Cuando registres un proyecto aparecerá aquí.'}
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {data.map((p) => (
              <li key={p.id}>
                <Link to={`/proyectos/${p.id}`} className="flex flex-col gap-2 px-4 py-4 hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-4 sm:px-5">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs text-slate-500">
                      {p.folio} · {meta.tipos[p.tipo]} · {p.periodo}
                    </p>
                    <p className="mt-0.5 font-semibold text-slate-900">{p.titulo}</p>
                    <p className="text-sm text-slate-600">
                      {p.tipo === 'externo' ? p.organismo : p.departamento}
                      {p.asesorAsignado && ` · Asesor: ${p.asesorAsignado.nombre}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-slate-600 sm:flex-col sm:items-end sm:gap-1">
                    <StatusBadge estado={p.estado} />
                    <span>{p.totalPostulaciones} {p.totalPostulaciones === 1 ? 'postulación' : 'postulaciones'}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
