import { useMeta } from '../context/MetaContext.jsx';

const ESTILOS = {
  registrado: 'bg-slate-100 text-slate-700 ring-slate-300',
  publicado: 'bg-sky-50 text-sky-800 ring-sky-200',
  en_revision_academica: 'bg-amber-50 text-amber-800 ring-amber-200',
  aprobado: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  asignado: 'bg-brand-50 text-brand-800 ring-brand-200',
  canalizado: 'bg-violet-50 text-violet-800 ring-violet-200',
  rechazado: 'bg-red-50 text-red-800 ring-red-200',
  // estados de postulación
  pendiente: 'bg-amber-50 text-amber-800 ring-amber-200',
  aceptada: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rechazada: 'bg-slate-100 text-slate-600 ring-slate-300',
};

export function StatusBadge({ estado, tipo = 'proyecto' }) {
  const meta = useMeta();
  const etiqueta = tipo === 'postulacion' ? meta.estadosPostulacion[estado] : meta.estados[estado];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${ESTILOS[estado] ?? ESTILOS.registrado}`}
    >
      {etiqueta ?? estado}
    </span>
  );
}
