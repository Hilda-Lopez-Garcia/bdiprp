import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toQuery } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useMeta } from '../context/MetaContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { ProjectCard } from '../components/ProjectCard.jsx';
import { EmptyState, ErrorMessage, FullPageLoader } from '../components/Feedback.jsx';

export default function CatalogPage() {
  const meta = useMeta();
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const [busqueda, setBusqueda] = useState(params.get('q') ?? '');
  const [organismoTxt, setOrganismoTxt] = useState(params.get('organismo') ?? '');
  // El servidor ya limita al estudiante a su carrera; no tiene sentido el filtro.
  const esEstudiante = user?.rol === 'estudiante';

  const filtros = {
    q: params.get('q') ?? '',
    carrera: esEstudiante ? '' : (params.get('carrera') ?? ''),
    departamento: params.get('departamento') ?? '',
    area: params.get('area') ?? '',
    tipo: params.get('tipo') ?? '',
    organismo: params.get('organismo') ?? '',
  };
  const { data, error, loading, reload } = useApi('/catalog' + toQuery(filtros));
  const recs = useApi(esEstudiante ? '/catalog/recomendados' : null);

  function actualizar(clave, valor) {
    setParams(
      (prev) => {
        const p = new URLSearchParams(prev);
        if (valor) p.set(clave, valor);
        else p.delete(clave);
        return p;
      },
      { replace: true },
    );
  }

  // Búsqueda con pequeño retraso para no consultar en cada tecla.
  useEffect(() => {
    const t = setTimeout(() => actualizar('q', busqueda.trim()), 300);
    return () => clearTimeout(t);
  }, [busqueda]);

  useEffect(() => {
    const t = setTimeout(() => actualizar('organismo', organismoTxt.trim()), 300);
    return () => clearTimeout(t);
  }, [organismoTxt]);

  function quitarFiltros() {
    setBusqueda('');
    setOrganismoTxt('');
    setParams({}, { replace: true });
  }

  const hayFiltros = Boolean(
    filtros.q || filtros.carrera || filtros.departamento || filtros.area || filtros.tipo || filtros.organismo,
  );

  return (
    <div>
      <h1 className="text-2xl font-bold">Catálogo de proyectos</h1>
      <p className="mt-1 text-slate-600">
        {esEstudiante
          ? 'Proyectos con postulación abierta para tu carrera: ' + user.carrera + '.'
          : 'Proyectos publicados con postulación abierta.'}
        {!user && ' Inicia sesión como estudiante para postularte.'}
      </p>

      <div className="mt-5">
        <label htmlFor="q" className="sr-only">Buscar</label>
        <input id="q" type="search" className="input" placeholder="Buscar por título, perfil u organismo"
          value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {!esEstudiante && (
          <div>
            <label htmlFor="carrera" className="sr-only">Carrera</label>
            <select id="carrera" className="input" value={filtros.carrera}
              onChange={(e) => actualizar('carrera', e.target.value)}>
              <option value="">Todas las carreras</option>
              {meta.carreras.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        )}
        <div>
          <label htmlFor="departamento" className="sr-only">Departamento</label>
          <select id="departamento" className="input" value={filtros.departamento}
            onChange={(e) => actualizar('departamento', e.target.value)}>
            <option value="">Todos los departamentos</option>
            {meta.departamentos.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="area" className="sr-only">Área</label>
          <select id="area" className="input" value={filtros.area}
            onChange={(e) => actualizar('area', e.target.value)}>
            <option value="">Todas las áreas</option>
            {meta.areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="tipo" className="sr-only">Tipo</label>
          <select id="tipo" className="input" value={filtros.tipo}
            onChange={(e) => actualizar('tipo', e.target.value)}>
            <option value="">Interno y externo</option>
            {Object.entries(meta.tipos).map(([valor, etiqueta]) => (
              <option key={valor} value={valor}>{etiqueta}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="organismo" className="sr-only">Organismo</label>
          <input id="organismo" type="search" className="input" placeholder="Organismo"
            value={organismoTxt} onChange={(e) => setOrganismoTxt(e.target.value)} />
        </div>
        {hayFiltros && (
          <div>
            <button type="button" className="btn btn-secondary w-full" onClick={quitarFiltros}>
              Quitar filtros
            </button>
          </div>
        )}
      </div>

      {esEstudiante && !hayFiltros && recs.data && recs.data.length > 0 && (
        <section className="mt-6">
          <h2 className="text-lg font-semibold">Recomendados para ti</h2>
          <p className="text-sm text-slate-600">Ordenados por afinidad con tu perfil.</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs.data.map((p) => (
              <ProjectCard key={p.id} project={p}
                extra={p.yaPostulado && <span className="text-xs font-semibold text-emerald-700">Ya te postulaste</span>} />
            ))}
          </div>
        </section>
      )}

      <div className="mt-6">
        {loading && !data ? (
          <FullPageLoader />
        ) : error ? (
          <ErrorMessage error={error} onRetry={reload} />
        ) : data.length === 0 ? (
          <EmptyState title={hayFiltros ? 'Ningún proyecto coincide con tu búsqueda' : 'Aún no hay proyectos publicados'}
            action={hayFiltros && (
              <button type="button" className="btn btn-secondary" onClick={quitarFiltros}>
                Quitar filtros
              </button>
            )}>
            {hayFiltros
              ? 'Prueba con otros filtros o con menos palabras.'
              : esEstudiante
                ? 'Por ahora no hay proyectos abiertos para tu carrera. Vuelve pronto.'
                : 'Vuelve pronto: los docentes y organismos están registrando propuestas.'}
          </EmptyState>
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-600">
              {data.length} {data.length === 1 ? 'proyecto' : 'proyectos'}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((p) => (
                <ProjectCard key={p.id} project={p}
                  extra={p.yaPostulado && <span className="text-xs font-semibold text-emerald-700">Ya te postulaste</span>} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}