import { Link, useParams } from 'react-router';
import { useApi } from '../hooks/useApi.js';
import { FullPageLoader } from '../components/Feedback.jsx';

const fecha = (iso) =>
  new Date(iso).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

export default function VerifyPage() {
  const { codigo } = useParams();
  const { data, error, loading } = useApi('/constancias/verificar/' + encodeURIComponent(codigo));

  if (loading && !data) return <FullPageLoader />;

  if (error || !data) {
    return (
      <div className="mx-auto max-w-xl py-10">
        <div className="card border-red-200 p-6 text-center">
          <p className="text-4xl" aria-hidden="true">✗</p>
          <h1 className="mt-2 text-xl font-bold text-red-800">Constancia no válida</h1>
          <p className="mt-2 text-sm text-slate-600">
            {error ? error.message : 'No se encontró la constancia.'}
          </p>
          <p className="mt-1 font-mono text-xs text-slate-500">Código consultado: {codigo}</p>
          <Link to="/catalogo" className="btn btn-secondary mt-5">Ir al catálogo</Link>
        </div>
      </div>
    );
  }

  const filas = [
    ['Folio del proyecto', data.folio],
    ['Título', data.titulo],
    [data.tipo === 'externo' ? 'Organismo' : 'Departamento', data.origen],
    ['Periodo', data.periodo],
    ['Asesor', data.asesor || 'Por asignar'],
    ['Estudiantes', data.estudiantes.join(', ') || '-'],
    ['Fecha de emisión', fecha(data.emitidaEn)],
  ];

  return (
    <div className="mx-auto max-w-xl py-10">
      <div className="card border-emerald-200 p-6">
        <div className="text-center">
          <p className="text-4xl text-emerald-600" aria-hidden="true">✓</p>
          <h1 className="mt-2 text-xl font-bold text-emerald-800">Constancia auténtica</h1>
          <p className="mt-1 text-sm text-slate-600">
            Este documento fue emitido por el Banco de Proyectos de Residencia Profesional del ITSAL.
          </p>
          <p className="mt-2 font-mono text-sm text-slate-500">Código {data.codigo}</p>
        </div>
        <dl className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
          {filas.map(([label, valor]) => (
            <div key={label}>
              <dt className="text-slate-500">{label}</dt>
              <dd className="mt-0.5 text-slate-900">{valor}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}