// Única fuente de verdad para los valores de dominio.
// El frontend los recibe desde GET /api/meta.

export const ROLES = {
  ESTUDIANTE: 'estudiante',
  DOCENTE: 'docente',
  EXTERNO: 'externo',
  JEFATURA: 'jefatura',
  VINCULACION: 'vinculacion',
  DIVISION: 'division_estudios',
};

export const ROL_LABELS = {
  estudiante: 'Estudiante',
  docente: 'Docente',
  externo: 'Organismo externo',
  jefatura: 'Jefatura de departamento',
  vinculacion: 'Gestión Tecnológica y Vinculación',
  division_estudios: 'División de Estudios Profesionales',
};

/** Roles administrativos que pueden ver todos los proyectos. */
export const ROLES_STAFF = [ROLES.JEFATURA, ROLES.VINCULACION, ROLES.DIVISION];

export const ESTADOS = {
  REGISTRADO: 'registrado',
  PUBLICADO: 'publicado',
  EN_REVISION: 'en_revision_academica',
  APROBADO: 'aprobado',
  ASIGNADO: 'asignado',
  CANALIZADO: 'canalizado',
  RECHAZADO: 'rechazado',
};

export const ESTADO_LABELS = {
  registrado: 'Registrado',
  publicado: 'Publicado',
  en_revision_academica: 'En revisión académica',
  aprobado: 'Aprobado',
  asignado: 'Asignado',
  canalizado: 'Canalizado',
  rechazado: 'Rechazado',
};

export const TIPOS = { INTERNO: 'interno', EXTERNO: 'externo' };
export const TIPO_LABELS = { interno: 'Interno', externo: 'Externo' };

export const ESTADOS_POSTULACION = {
  PENDIENTE: 'pendiente',
  ACEPTADA: 'aceptada',
  RECHAZADA: 'rechazada',
};

export const ESTADO_POSTULACION_LABELS = {
  pendiente: 'En espera',
  aceptada: 'Aceptada',
  rechazada: 'No seleccionada',
};

/** Etiquetas para el historial de revisiones. */
export const ACCION_LABELS = {
  registrar: 'Registró el proyecto',
  editar: 'Editó el proyecto',
  publicar: 'Publicó el proyecto en el banco',
  revisar_vinculacion: 'Revisó el proyecto (Vinculación)',
  validar_division: 'Validó el proyecto (División de Estudios)',
  iniciar_revision: 'Pasó el proyecto a revisión de academia',
  aprobar: 'Aprobó el proyecto',
  asignar: 'Asignó asesor y estudiantes',
  canalizar: 'Canalizó a Gestión Tecnológica y Vinculación',
  rechazar: 'Rechazó el proyecto',
  observar: 'Agregó una observación',
};

// Carreras de ITSAL (nombres cortos, tal como se usan en el instituto).
export const CARRERAS = [
  'TICS',
  'Mecánica',
  'Electrónica',
  'Química',
  'Ferroviaria',
  'Administración de Empresas',
  'Gestión Empresarial',
  'Acuicultura',
];

// Agrupación provisional de carreras por departamento académico.
export const DEPARTAMENTO_CARRERAS = {
  'Sistemas y Computación': ['TICS'],
  'Eléctrica y Electrónica': ['Electrónica'],
  'Metal-Mecánica': ['Mecánica', 'Ferroviaria'],
  'Química y Bioquímica': ['Química'],
  'Ciencias del Mar': ['Acuicultura'],
  'Ciencias Económico-Administrativas': ['Administración de Empresas', 'Gestión Empresarial'],
};
export const DEPARTAMENTOS = Object.keys(DEPARTAMENTO_CARRERAS);

export const departamentoDeCarrera = (carrera) =>
  DEPARTAMENTOS.find((d) => DEPARTAMENTO_CARRERAS[d].includes(carrera)) ?? null;

export const AREAS = [
  'Desarrollo de software',
  'Redes y telecomunicaciones',
  'Ciencia de datos',
  'Electrónica y automatización',
  'Energía y mantenimiento',
  'Procesos industriales',
  'Transporte ferroviario',
  'Acuicultura y pesca',
  'Medio ambiente',
  'Calidad y mejora continua',
  'Administración y finanzas',
];

export const MAX_ESTUDIANTES_POR_PROYECTO = 5;

/** Periodo semestral: enero-junio = "AAAA-1", julio-diciembre = "AAAA-2". */
export function periodoActual(fecha = new Date()) {
  return `${fecha.getFullYear()}-${fecha.getMonth() < 6 ? 1 : 2}`;
}
