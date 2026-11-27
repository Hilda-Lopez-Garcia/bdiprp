import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useMeta } from '../context/MetaContext.jsx';
import { ErrorMessage, FullPageLoader, Spinner } from '../components/Feedback.jsx';

const VACIO = {
  titulo: '', departamento: '', area: '', carrerasObjetivo: [], perfilRequerido: '', numEstudiantes: 1,
  asesorPropuestoId: '', objetivo: '', planteamiento: '', justificacion: '', alcances: '', limitaciones: '',
  actividades: '', resultadosEsperados: '',
};

const SECCIONES = [
  ['objetivo', 'Objetivo general', '¿Qué se quiere lograr con el proyecto?'],
  ['planteamiento', 'Planteamiento del problema', '¿Qué situación o necesidad lo origina?'],
  ['justificacion', 'Justificación', '¿Por qué es importante y a quién beneficia?'],
  ['alcances', 'Alcances', '¿Qué incluye el proyecto?'],
  ['limitaciones', 'Limitaciones', '¿Qué queda fuera o qué restricciones tiene?'],
  ['actividades', 'Actividades principales', 'Enumera las etapas de trabajo.'],
  ['resultadosEsperados', 'Resultados esperados', 'Entregables y metas medibles.'],
];

export default function ProjectFormPage() {
  const { id } = useParams();
  const editando = Boolean(id);
  const { user } = useAuth();
  const meta = useMeta();
  const navigate = useNavigate();
  const docentes = useApi('/meta/docentes');
  const existente = useApi(editando ? `/projects/${id}` : null);

  const [form, setForm] = useState(() => ({
    ...VACIO,
    departamento: user.rol === 'docente' ? (user.departamento ?? '') : '',
    asesorPropuestoId: user.rol === 'docente' ? String(user.id) : '',
  }));
  const [errores, setErrores] = useState({});
  const [error, setError] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [idea, setIdea] = useState('');
  const [redactando, setRedactando] = useState(false);
  const [errorIA, setErrorIA] = useState(null);
  const [avisoIA, setAvisoIA] = useState(null);
  const [modoOtra, setModoOtra] = useState(false);
  const [areaOtra, setAreaOtra] = useState('');
  const areaFinal = modoOtra ? areaOtra.trim() : form.area;

  useEffect(() => {
    const p = existente.data;
    if (!p) return;
    const valores = Object.fromEntries(Object.keys(VACIO).map((k) => [k, p[k] ?? '']));
    setForm({
      ...valores,
      asesorPropuestoId: user.rol === 'docente'
        ? String(user.id)
        : (p.asesorPropuestoId ? String(p.asesorPropuestoId) : ''),
    });
    if (p.area && !meta.areas.includes(p.area)) {
      setModoOtra(true);
      setAreaOtra(p.area);
    }
  }, [existente.data]);

  if (editando && existente.loading) return <FullPageLoader />;
  if (editando && existente.error) return <ErrorMessage error={existente.error} />;
  if (editando && existente.data && !existente.data.puedeEditar) {
    return <ErrorMessage error={{ message: 'Este proyecto ya no se puede editar porque avanzó en el flujo.' }} />;
  }

  const set = (campo) => (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  const toggleCarrera = (c) =>
    setForm((f) => ({
      ...f,
      carrerasObjetivo: f.carrerasObjetivo.includes(c) ? f.carrerasObjetivo.filter((x) => x !== c) : [...f.carrerasObjetivo, c],
    }));

  async function generarBorrador() {
    setErrorIA(null);
    setAvisoIA(null);
    const hayTexto = SECCIONES.some(([campo]) => String(form[campo] ?? '').trim());
    if (hayTexto && !window.confirm('Ya escribiste en algunas secciones. ¿Reemplazarlas con el borrador de la IA?')) {
      return;
    }
    setRedactando(true);
    try {
      const r = await api('/ai/proyecto', {
        method: 'POST',
        body: { titulo: form.titulo, area: areaFinal, idea: idea || null },
      });
      setForm((f) => ({ ...f, ...r.campos }));
      setAvisoIA(
        r.fuente === 'ia'
          ? 'Borrador generado con IA. Revísalo y edítalo antes de guardar.'
          : 'Borrador generado con plantilla. Revísalo y edítalo antes de guardar.'
      );
    } catch (err) {
      setErrorIA(err);
    } finally {
      setRedactando(false);
    }
  }

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    setErrores({});
    setGuardando(true);
    const body = {
      ...form,
      area: areaFinal,
      departamento: form.departamento || null,
      numEstudiantes: Number(form.numEstudiantes),
      asesorPropuestoId: form.asesorPropuestoId ? Number(form.asesorPropuestoId) : null,
    };
    try {
      const r = editando
        ? await api(`/projects/${id}`, { method: 'PUT', body })
        : await api('/projects', { method: 'POST', body });
      navigate(`/proyectos/${r.id}`, { state: { mensaje: editando ? 'Cambios guardados.' : `Proyecto registrado con folio ${r.folio}.` } });
    } catch (err) {
      setError(err);
      if (err.details) setErrores(Object.fromEntries(err.details.map((d) => [d.campo, d.mensaje])));
      setGuardando(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  const fieldError = (campo) =>
    errores[campo] && <p className="mt-1 text-sm text-red-700">{errores[campo]}</p>;

  return (
    <form onSubmit={guardar} className="mx-auto max-w-3xl" noValidate>
      <Link to={editando ? `/proyectos/${id}` : '/proyectos'} className="text-sm font-medium text-brand-700 hover:underline">
        ← Volver
      </Link>
      <h1 className="mt-2 text-2xl font-bold">{editando ? 'Editar proyecto' : 'Registrar proyecto'}</h1>
      <p className="mt-1 text-slate-600">
        {user.rol === 'externo'
          ? `Propuesta de ${user.organismo}. Vinculación y División de Estudios la revisarán antes de publicarla.`
          : 'Se asignará un folio único al guardar. Podrás editarlo mientras no lo publiques.'}
      </p>

      <div className="mt-5"><ErrorMessage error={error} /></div>

      <section className="card mt-5 space-y-5 p-5 sm:p-6">
        <h2 className="font-semibold">Datos generales</h2>
        <div>
          <label htmlFor="titulo" className="label">Título del proyecto</label>
          <input id="titulo" className="input" value={form.titulo} onChange={set('titulo')} maxLength={200} />
          {fieldError('titulo')}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="departamento" className="label">
              Departamento académico{user.rol === 'externo' && ' (opcional)'}
            </label>
            <select id="departamento" className="input" value={form.departamento} onChange={set('departamento')}>
              <option value="">Selecciona…</option>
              {meta.departamentos.map((d) => <option key={d}>{d}</option>)}
            </select>
            {fieldError('departamento')}
          </div>
          <div>
            <label htmlFor="area" className="label">Área</label>
            <select id="area" className="input" value={modoOtra ? '_otro_' : form.area}
              onChange={(e) => {
                if (e.target.value === '_otro_') {
                  setModoOtra(true);
                } else {
                  setModoOtra(false);
                  setForm((f) => ({ ...f, area: e.target.value }));
                }
              }}>
              <option value="">Selecciona…</option>
              {meta.areas.map((a) => <option key={a}>{a}</option>)}
              <option value="_otro_">Otro…</option>
            </select>
            {modoOtra && (
              <input className="input mt-2" value={areaOtra} onChange={(e) => setAreaOtra(e.target.value)}
                maxLength={80} placeholder="Escribe el área del proyecto" aria-label="Otra área" />
            )}
            {fieldError('area')}
          </div>
          <div>
            <label htmlFor="numEstudiantes" className="label">Número de estudiantes</label>
            <input id="numEstudiantes" type="number" inputMode="numeric" min={1} max={meta.maxEstudiantes}
              className="input" value={form.numEstudiantes} onChange={set('numEstudiantes')} />
            {fieldError('numEstudiantes')}
          </div>
          <div>
            <label htmlFor="asesor" className="label">Docente asesor propuesto{user.rol === 'externo' && ' (opcional)'}</label>
            {user.rol === 'docente' ? (
              <input id="asesor" className="input cursor-not-allowed" value={user.nombre} readOnly />
            ) : (
              <select id="asesor" className="input" value={form.asesorPropuestoId} onChange={set('asesorPropuestoId')}>
                <option value="">Sin propuesta</option>
                {docentes.data?.map((d) => (
                  <option key={d.id} value={d.id}>{d.nombre}</option>
                ))}
              </select>
            )}
          </div>
        </div>

        <fieldset>
          <legend className="label">Carreras a las que va dirigido</legend>
          <div className="flex flex-wrap gap-2">
            {meta.carreras.map((c) => {
              const activo = form.carrerasObjetivo.includes(c);
              return (
                <button key={c} type="button" aria-pressed={activo} onClick={() => toggleCarrera(c)}
                  className={`rounded-full px-3 py-1.5 text-sm transition-colors ${
                    activo ? 'bg-brand-700 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100'
                  }`}>
                  {c}
                </button>
              );
            })}
          </div>
          {fieldError('carrerasObjetivo')}
        </fieldset>

        <div>
          <label htmlFor="perfilRequerido" className="label">Perfil requerido del estudiante</label>
          <textarea id="perfilRequerido" rows={3} className="input" value={form.perfilRequerido} onChange={set('perfilRequerido')}
            placeholder="Conocimientos, habilidades y herramientas que necesita." />
          {fieldError('perfilRequerido')}
        </div>
      </section>

      <section className="card mt-5 space-y-5 p-5 sm:p-6">
        <h2 className="font-semibold">Contenido de la propuesta</h2>

        <div className="rounded-lg border border-brand-200 bg-brand-50/40 p-4">
          <label htmlFor="ideaIA" className="label">Idea breve para la IA (opcional)</label>
          <textarea id="ideaIA" rows={2} className="input" value={idea} maxLength={1500}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Describe en una o dos frases qué quieres lograr." />
          <button type="button" className="btn btn-secondary mt-3 w-full sm:w-auto" onClick={generarBorrador} disabled={redactando}>
            {redactando && <Spinner className="size-4" />}
            Generar borrador con IA
          </button>
          <p className="mt-2 text-xs text-slate-600">
            Usa el título y el área de arriba. Llena las 7 secciones y podrás editarlas.
          </p>
          <ErrorMessage error={errorIA} />
          {avisoIA && (
            <p role="status" className="mt-2 text-sm text-emerald-800">{avisoIA}</p>
          )}
        </div>

        {SECCIONES.map(([campo, etiqueta, ayuda]) => (
          <div key={campo}>
            <label htmlFor={campo} className="label">{etiqueta}</label>
            <textarea id={campo} rows={3} className="input" value={form[campo]} onChange={set(campo)} placeholder={ayuda} />
            {fieldError(campo)}
          </div>
        ))}
      </section>

      <div className="sticky bottom-0 -mx-4 mt-6 flex justify-end gap-3 border-t border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:px-0">
        <Link to={editando ? `/proyectos/${id}` : '/proyectos'} className="btn btn-secondary">Cancelar</Link>
        <button type="submit" className="btn btn-primary" disabled={guardando}>
          {guardando && <Spinner className="size-4" />}
          {editando ? 'Guardar cambios' : 'Registrar proyecto'}
        </button>
      </div>
    </form>
  );
}