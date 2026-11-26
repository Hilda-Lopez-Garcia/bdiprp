import { useState } from 'react';
import { descargarArchivo } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { ErrorMessage, FullPageLoader, Spinner } from '../components/Feedback.jsx';

function Tarjeta({ titulo, valor, nota }) {
  return (
    <div className="card p-4">
      <p className="text-sm text-slate-600">{titulo}</p>
      <p className="mt-1 text-3xl font-bold text-slate-900">{valor}</p>
      {nota && <p className="mt-1 text-xs text-slate-500">{nota}</p>}
    </div>
  );
}

function Barras({ titulo, items }) {
  const max = Math.max(1, ...items.map((i) => i.total));
  return (
    <section className="card p-5">
      <h2 className="font-semibold">{titulo}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Sin datos todavía.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {items.map((i) => (
            <li key={i.etiqueta}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-700">{i.etiqueta}</span>
                <span className="font-semibold text-slate-900">{i.total}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-brand-600" style={{ width: (i.total / max) * 100 + '%' }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function DashboardPage() {
  const { data, error, loading, reload } = useApi('/dashboard');
  const [bajando, setBajando] = useState(false);
  const [errorExcel, setErrorExcel] = useState(null);

  if (loading && !data) return <FullPageLoader />;
  if (error) return <ErrorMessage error={error} onRetry={reload} />;

  async function exportar() {
    setErrorExcel(null);
    setBajando(true);
    try {
      await descargarArchivo('/dashboard/excel', 'dashboard-bdiprp.xlsx');
    } catch (err) {
      setErrorExcel(err);
    } finally {
      setBajando(false);
    }
  }

  const r = data.resumen;

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="mt-1 text-slate-600">Indicadores del banco de proyectos de Residencia Profesional.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={exportar} disabled={bajando}>
          {bajando && <Spinner className="size-4" />}
          Exportar Excel
        </button>
      </div>
      <ErrorMessage error={errorExcel} />

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tarjeta titulo="Proyectos" valor={r.totalProyectos} />
        <Tarjeta titulo="Publicados" valor={r.publicados} nota="Con postulación abierta" />
        <Tarjeta titulo="En proceso" valor={r.enProceso} nota="Revisión o aprobados" />
        <Tarjeta titulo="Asignados" valor={r.asignados} nota="Asignados o canalizados" />
        <Tarjeta titulo="Postulaciones" valor={r.totalPostulaciones} />
        <Tarjeta titulo="Estudiantes asignados" valor={r.estudiantesAsignados} />
        <Tarjeta titulo="Plazas ofrecidas" valor={r.plazasOfrecidas} />
        <Tarjeta titulo="Rechazados" valor={r.rechazados} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Barras titulo="Por estado" items={data.porEstado} />
        <Barras titulo="Por tipo" items={data.porTipo} />
        <Barras titulo="Por departamento" items={data.porDepartamento} />
        <Barras titulo="Por carrera" items={data.porCarrera} />
        <Barras titulo="Por organismo" items={data.porOrganismo} />
        <Barras titulo="Por periodo" items={data.porPeriodo} />
      </div>
    </div>
  );
}