import { Link } from 'react-router';
import { StatusBadge } from './StatusBadge.jsx';

export function ProjectCard({ project, mostrarEstado = false, extra }) {
  const origen = project.tipo === 'externo' ? project.organismo : project.departamento;
  return (
    <article className="card flex flex-col p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <p className="font-mono text-xs text-slate-500">{project.folio}</p>
        {mostrarEstado ? (
          <StatusBadge estado={project.estado} />
        ) : (
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {project.tipo === 'externo' ? 'Externo' : 'Interno'}
          </span>
        )}
      </div>

      <h3 className="mt-2 text-base font-semibold leading-snug">
        <Link to={`/proyectos/${project.id}`} className="hover:text-brand-700 hover:underline">
          {project.titulo}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-slate-600">{origen}</p>

      {typeof project.afinidad === 'number' && (
        <div className="mt-3 rounded-lg bg-emerald-50 p-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-emerald-800">Afinidad</span>
            <span className="font-bold text-emerald-800">{project.afinidad}%</span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-emerald-100">
            <div className="h-full rounded-full bg-emerald-600" style={{ width: project.afinidad + '%' }} />
          </div>
          {project.razones?.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-emerald-900">
              {project.razones.map((r) => <li key={r}>{r}</li>)}
            </ul>
          )}
        </div>
      )}

      <p className="mt-3 line-clamp-2 text-sm text-slate-700">{project.objetivo}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs text-brand-800">{project.area}</span>
        {project.carrerasObjetivo.slice(0, 2).map((c) => (
          <span key={c} className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
            {c}
          </span>
        ))}
        {project.carrerasObjetivo.length > 2 && (
          <span className="px-1 text-xs text-slate-500">+{project.carrerasObjetivo.length - 2}</span>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-sm">
        <span className="text-slate-600">
          <strong className="text-slate-900">{project.plazasDisponibles}</strong> de {project.numEstudiantes}{' '}
          {project.numEstudiantes === 1 ? 'plaza' : 'plazas'} ·{' '}
          {project.totalPostulaciones} {project.totalPostulaciones === 1 ? 'postulación' : 'postulaciones'}
        </span>
        {extra}
      </div>
    </article>
  );
}
