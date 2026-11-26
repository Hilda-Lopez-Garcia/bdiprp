// Menú y página de inicio por rol.
const STAFF = ['jefatura', 'vinculacion', 'division_estudios'];

export function navItems(rol) {
  if (!rol) return [{ to: '/catalogo', label: 'Catálogo de proyectos' }];
  if (rol === 'estudiante') {
    return [
      { to: '/catalogo', label: 'Catálogo' },
      { to: '/mis-postulaciones', label: 'Mis postulaciones' },
    ];
  }
  if (rol === 'docente') {
    return [
      { to: '/proyectos', label: 'Mis proyectos' },
      { to: '/proyectos/nuevo', label: 'Registrar proyecto' },
      { to: '/catalogo', label: 'Catálogo' },
    ];
  }
  if (rol === 'externo') {
    return [
      { to: '/proyectos', label: 'Mis proyectos' },
      { to: '/proyectos/nuevo', label: 'Registrar proyecto' },
    ];
  }
  if (STAFF.includes(rol)) {
    return [
      { to: '/proyectos', label: 'Bandeja de proyectos' },
      { to: '/dashboard', label: 'Dashboard' },
      { to: '/catalogo', label: 'Catálogo' },
    ];
  }
  return [];
}

export function homePath(rol) {
  return rol === 'estudiante' ? '/catalogo' : '/proyectos';
}

export const puedeRegistrar = (rol) => rol === 'docente' || rol === 'externo';
export const esStaff = (rol) => STAFF.includes(rol);
