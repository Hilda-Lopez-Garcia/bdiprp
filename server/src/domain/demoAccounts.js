// Credenciales de las cuentas del seed. Solo se exponen al frontend
// (GET /api/meta) cuando DEMO_MODE=true.
export const DEMO_NIP = '2026';
export const DEMO_PASSWORD_EXTERNO = 'Istmo2026';

export const DEMO_ACCOUNTS = [
  { rol: 'estudiante', identificador: 'L231020101', credencial: DEMO_NIP },
  { rol: 'docente', identificador: 'alfonso.escobar@salinacruz.tecnm.mx', credencial: DEMO_NIP },
  { rol: 'jefatura', identificador: 'jefatura.academica@salinacruz.tecnm.mx', credencial: DEMO_NIP },
  { rol: 'externo', identificador: 'contacto@agroistmo.test', credencial: DEMO_PASSWORD_EXTERNO },
  { rol: 'vinculacion', identificador: 'vinculacion@salinacruz.tecnm.mx', credencial: DEMO_NIP },
  { rol: 'division_estudios', identificador: 'division.estudios@salinacruz.tecnm.mx', credencial: DEMO_NIP },
];
