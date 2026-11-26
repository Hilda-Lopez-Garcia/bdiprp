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

// Lista provisional; ajustar con la oferta oficial de ITSAL.
export const CARRERAS = [
  'Ingeniería en Sistemas Computacionales',
  'Ingeniería Industrial',
  'Ingeniería Mecánica',
  'Ingeniería Electromecánica',
  'Ingeniería Química',
  'Ingeniería en Gestión Empresarial',
  'Ingeniería Civil',
  'Arquitectura',
  'Contador Público',
];

// Lista provisional de departamentos académicos.
export const DEPARTAMENTOS = [
  'Sistemas y Computación',
  'Ingeniería Industrial',
  'Metal-Mecánica',
  'Ingeniería Química y Bioquímica',
  'Ciencias Económico-Administrativas',
  'Ciencias de la Tierra',
];

export const AREAS = [
  'Desarrollo de software',
  'Redes e infraestructura',
  'Ciencia de datos',
  'Procesos industriales',
  'Calidad y mejora continua',
  'Energía y mantenimiento',
  'Medio ambiente',
  'Construcción e infraestructura',
  'Diseño arquitectónico',
  'Administración y finanzas',
];

export const MAX_ESTUDIANTES_POR_PROYECTO = 5;

/** Periodo semestral: enero-junio = "AAAA-1", julio-diciembre = "AAAA-2". */
export function periodoActual(fecha = new Date()) {
  return `${fecha.getFullYear()}-${fecha.getMonth() < 6 ? 1 : 2}`;
}
