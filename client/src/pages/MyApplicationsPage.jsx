import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { EmptyState, ErrorMessage, FullPageLoader } from '../components/Feedback.jsx';

export default function MyApplicationsPage() {
  const { data, error, loading, reload } = useApi('/applications/mine');
  const [accionError, setAccionError] = useState(null);

  async function retirar(id) {
    if (!window.confirm('¿Retirar tu postulación a este proyecto?')) return;
    setAccionError(null);
    try {
      await api(`/applications/${id}`, { method: 'DELETE' });
      reload();
    } catch (e) {
      setAccionError(e);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold">Mis postulaciones</h1>
      <p className="mt-1 text-slate-600">Sigue el avance de los proyectos a los que te postulaste.</p>

      <div className="mt-5 space-y-4">
        <ErrorMessage error={accionError} />
        {loading && !data ? (
          <FullPageLoader />
        ) : error ? (
          <ErrorMessage error={error} onRetry={reload} />
        ) : data.length === 0 ? (
          <EmptyState title="Todavía no te has postulado"
            action={<Link to="/catalogo" className="btn btn-primary">Explorar el catálogo</Link>}>
            Revisa el catálogo y postúlate a los proyectos que se ajusten a tu perfil.
          </EmptyState>
        ) : (
          <ul className="card divide-y divide-slate-100">
            {data.map((a) => (
              <li key={a.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-xs text-slate-500">{a.project.folio}</p>
                  <Link to={`/proyectos/${a.project.id}`} className="font-semibold text-slate-900 hover:text-brand-700 hover:underline">
                    {a.project.titulo}
                  </Link>
                  <p className="text-sm text-slate-600">
                    {a.project.tipo === 'externo' ? a.project.organismo : a.project.departamento}
                    {a.project.asesorAsignado && ` · Asesor: ${a.project.asesorAsignado.nombre}`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    Postulación <StatusBadge estado={a.estado} tipo="postulacion" />
                  </span>
                  <span className="flex items-center gap-2 text-xs text-slate-500">
                    Proyecto <StatusBadge estado={a.project.estado} />
                  </span>
                  {a.estado === 'pendiente' && a.project.estado === 'publicado' && (
                    <button type="button" onClick={() => retirar(a.id)} className="text-xs font-medium text-red-700 hover:underline">
                      Retirar postulación
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
