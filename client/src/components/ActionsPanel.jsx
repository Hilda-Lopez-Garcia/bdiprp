import { useState } from 'react';
import { api } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { ErrorMessage, Spinner } from './Feedback.jsx';

/**
 * Dibuja las acciones que el servidor permite (project.acciones).
 * Cada acción se confirma en un panel con observaciones opcionales u
 * obligatorias; "asignar" pide además asesor y estudiantes.
 */
export function ActionsPanel({ project, onUpdated }) {
  const [activa, setActiva] = useState(null);
  if (!project.acciones.length) return null;

  return (
    <section className="card p-5" aria-labelledby="acciones-titulo">
      <h2 id="acciones-titulo" className="font-semibold">Acciones disponibles</h2>
      {!activa ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {project.acciones.map((a) => (
            <button key={a.clave} type="button" onClick={() => setActiva(a)}
              className={`btn ${a.peligro ? 'btn-secondary text-red-700' : a.clave === 'observar' ? 'btn-secondary' : 'btn-primary'}`}>
              {a.etiqueta}
            </button>
          ))}
        </div>
      ) : (
        <ActionForm key={activa.clave} accion={activa} project={project}
          onCancel={() => setActiva(null)}
          onDone={(p) => { setActiva(null); onUpdated(p); }} />
      )}
    </section>
  );
}

function ActionForm({ accion, project, onCancel, onDone }) {
  const [observaciones, setObservaciones] = useState('');
  const [asesorId, setAsesorId] = useState(String(project.asesorPropuestoId ?? ''));
  const [seleccion, setSeleccion] = useState([]);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const esAsignar = accion.clave === 'asignar';
  const asesorFijo = project.tipo === 'interno' && Boolean(project.asesorPropuestoId);
  const docentes = useApi(esAsignar ? '/meta/docentes' : null);
  const pendientes = project.postulaciones.filter((a) => a.estado === 'pendiente');

  const toggle = (id) =>
    setSeleccion((s) => (s.includes(id) ? s.filter((x) => x !== id) : s.length < project.numEstudiantes ? [...s, id] : s));

  async function enviar(e) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const body = { accion: accion.clave, observaciones };
      if (esAsignar) Object.assign(body, { asesorId: Number(asesorId), estudianteIds: seleccion });
      onDone(await api(`/projects/${project.id}/transitions`, { method: 'POST', body }));
    } catch (err) {
      setError(err);
      setEnviando(false);
    }
  }

  const faltanDatos =
    (accion.requiereObservaciones && !observaciones.trim()) || (esAsignar && ((!asesorFijo && !asesorId) || seleccion.length === 0));

  return (
    <form onSubmit={enviar} className="mt-3 space-y-4">
      <p className="text-sm font-semibold text-slate-900">{accion.etiqueta}</p>

      {esAsignar && (
        <>
          <div>
           <label htmlFor="asesor" className="label">Docente asesor</label>
            {asesorFijo ? (
              <input id="asesor" className="input cursor-not-allowed" readOnly
                value={docentes.data?.find((d) => d.id === project.asesorPropuestoId)?.nombre ?? 'Asesor propuesto'} />
            ) : (
              <select id="asesor" className="input" value={asesorId} onChange={(e) => setAsesorId(e.target.value)}>
                <option value="">Selecciona…</option>
                {docentes.data?.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
              </select>
            )}
          </div>
          <fieldset>
            <legend className="label">
              Estudiantes ({seleccion.length} de {project.numEstudiantes} como máximo)
            </legend>
            <ul className="space-y-2">
              {pendientes.map((a) => (
                <li key={a.id}>
                  <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 p-3 has-[:checked]:border-brand-400 has-[:checked]:bg-brand-50">
                    <input type="checkbox" className="mt-1 size-4 accent-brand-700" checked={seleccion.includes(a.estudianteId)}
                      onChange={() => toggle(a.estudianteId)}
                      disabled={!seleccion.includes(a.estudianteId) && seleccion.length >= project.numEstudiantes} />
                    <span className="text-sm">
                      <span className="block font-medium text-slate-900">{a.estudiante.nombre}</span>
                      <span className="block text-slate-600">{a.estudiante.carrera}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Las postulaciones no seleccionadas se marcarán como no seleccionadas.</p>
          </fieldset>
        </>
      )}

      <div>
        <label htmlFor="observaciones" className="label">
          Observaciones{accion.requiereObservaciones ? '' : ' (opcional)'}
        </label>
        <textarea id="observaciones" rows={3} className="input" value={observaciones}
          onChange={(e) => setObservaciones(e.target.value)}
          placeholder={accion.peligro ? 'Explica el motivo para que el autor pueda corregirlo.' : 'Acuerdos o comentarios para el historial.'} />
      </div>

      <ErrorMessage error={error} />

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={enviando}>Cancelar</button>
        <button type="submit" className={`btn ${accion.peligro ? 'btn-danger' : 'btn-primary'}`} disabled={enviando || faltanDatos}>
          {enviando && <Spinner className="size-4" />}
          Confirmar
        </button>
      </div>
    </form>
  );
}
