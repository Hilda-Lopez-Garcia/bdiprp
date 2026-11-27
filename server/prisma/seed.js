// Datos de demostración. Los proyectos avanzan con el mismo servicio de
// flujo que la API y las postulaciones pasan por las mismas validaciones
// (incluida la de carrera), así el historial queda coherente.
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db.js';
import { env } from '../src/config/env.js';
import { departamentoDeCarrera } from '../src/domain/constants.js';
import { DEMO_NIP, DEMO_PASSWORD_EXTERNO } from '../src/domain/demoAccounts.js';
import { validarCredencial } from '../src/services/credentials.js';
import { registerProject, transition } from '../src/services/projectWorkflow.js';
import { apply } from '../src/services/applications.js';
process.env.AVISOS_DESACTIVADOS = '1';

const D = env.dominioInstitucional;

// Matrículas ficticias de demostración.
const ESTUDIANTES = [
  { clave: 'ana', nombre: 'Ana Martínez Cruz', matricula: 'L231020101', carrera: 'TICS', perfil: 'Desarrollo web con React y Node.js, bases de datos SQL, diseño de interfaces.' },
  { clave: 'carlos', nombre: 'Carlos Ruiz Toledo', matricula: 'L231020102', carrera: 'Electrónica', perfil: 'Microcontroladores, sensores, Python e Internet de las cosas.' },
  { clave: 'luis', nombre: 'Luis Hernández Vásquez', matricula: 'L231020103', carrera: 'Gestión Empresarial', perfil: 'Mejora de procesos, manufactura esbelta, Excel avanzado.' },
  { clave: 'sofia', nombre: 'Sofía Jiménez Orozco', matricula: 'L231020104', carrera: 'Mecánica', perfil: 'Mantenimiento industrial, eficiencia energética, dibujo mecánico.' },
  { clave: 'maria', nombre: 'María Gómez Santiago', matricula: 'L231020105', carrera: 'Química', perfil: 'Análisis de laboratorio, tratamiento de aguas, normatividad ambiental.' },
  { clave: 'diego', nombre: 'Diego López Matus', matricula: 'L231020106', carrera: 'Ferroviaria', perfil: 'Mantenimiento de vía, señalización y seguridad ferroviaria.' },
  { clave: 'fernanda', nombre: 'Fernanda Velásquez Ríos', matricula: 'L231020107', carrera: 'Acuicultura', perfil: 'Cultivo de camarón, calidad del agua, manejo de estanques.' },
  { clave: 'ricardo', nombre: 'Ricardo Pérez Antonio', matricula: 'L231020108', carrera: 'Administración de Empresas', perfil: 'Atención al cliente, finanzas básicas, planeación estratégica.' },
  { clave: 'jesus', nombre: 'Jesús Ramírez Orozco', matricula: 'L231020109', carrera: 'Mecánica', perfil: 'Máquinas-herramienta, soldadura, mantenimiento preventivo.' },
];

const DOCENTES = [
  { clave: 'alfonso', nombre: 'Alfonso Miguel Escobar', email: `alfonso.escobar@${D}`, carrera: 'TICS' },
  { clave: 'rosendo', nombre: 'Rosendo Rosales', email: `rosendo.rosales@${D}`, carrera: 'Electrónica' },
  { clave: 'cayetano', nombre: 'Cayetano', email: `cayetano@${D}`, carrera: 'Gestión Empresarial' },
  { clave: 'tomas', nombre: 'Tomás', email: `tomas@${D}`, carrera: 'Acuicultura' },
  { clave: 'margarita', nombre: 'Margarita', email: `margarita@${D}`, carrera: 'Química' },
  { clave: 'beatriz', nombre: 'Beatriz', email: `beatriz@${D}`, carrera: 'Mecánica' },
  { clave: 'mario', nombre: 'Mario Guillermo', email: `mario.guillermo@${D}`, carrera: 'Ferroviaria' },
];

const PERSONAL = [
  { clave: 'jefatura', nombre: 'Jefatura Académica (demo)', email: `jefatura.academica@${D}`, rol: 'jefatura' },
  { clave: 'vinculacion', nombre: 'Gestión Tecnológica y Vinculación (demo)', email: `vinculacion@${D}`, rol: 'vinculacion' },
  { clave: 'division', nombre: 'División de Estudios Profesionales (demo)', email: `division.estudios@${D}`, rol: 'division_estudios' },
];

const EXTERNOS = [
  { clave: 'agro', nombre: 'Ing. Fernando Ortiz', email: 'contacto@agroistmo.test', organismo: 'Agroindustrias del Istmo (demo)' },
  { clave: 'ferro', nombre: 'Ing. Paola Nolasco', email: 'contacto@logisticaferroviaria.test', organismo: 'Logística Ferroviaria del Sur (demo)' },
];

const P = (campos) => ({
  numEstudiantes: 2,
  periodo: '2026-2',
  alcances: 'Se entregará una versión funcional probada con usuarios reales del área.',
  limitaciones: 'El proyecto se desarrolla durante el periodo de residencia (4 a 6 meses) con los recursos disponibles del área.',
  ...campos,
  carrerasObjetivo: JSON.stringify(campos.carrerasObjetivo),
});

async function main() {
  for (const [rol, valor] of [['docente', DEMO_NIP], ['externo', DEMO_PASSWORD_EXTERNO]]) {
    const error = validarCredencial(rol, valor);
    if (error) throw new Error(`Credencial demo inválida para ${rol}: ${error}`);
  }

  // Limpieza en orden de dependencias (permite correr el seed varias veces).
  await prisma.certificate.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.revision.deleteMany();
  await prisma.application.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.project.deleteMany();
  await prisma.folioCounter.deleteMany();
  await prisma.user.deleteMany();

  const nipHash = await bcrypt.hash(DEMO_NIP, 10);
  const passHash = await bcrypt.hash(DEMO_PASSWORD_EXTERNO, 10);
  const u = {};
  const crear = async (clave, data) => {
    u[clave] = await prisma.user.create({ data });
  };

  for (const { clave, ...e } of ESTUDIANTES) {
    await crear(clave, { ...e, email: `${e.matricula.toLowerCase()}@${D}`, rol: 'estudiante', passwordHash: nipHash });
  }
  for (const { clave, ...d } of DOCENTES) {
    await crear(clave, { ...d, rol: 'docente', departamento: departamentoDeCarrera(d.carrera), passwordHash: nipHash });
  }
  for (const { clave, ...p } of PERSONAL) {
    await crear(clave, { ...p, passwordHash: nipHash });
  }
  for (const { clave, ...x } of EXTERNOS) {
    await crear(clave, { ...x, rol: 'externo', passwordHash: passHash });
  }

  const postular = (proyecto, estudiante, motivacion) => apply(proyecto.id, estudiante, motivacion);

  // 1. Publicado, con postulación abierta (TICS).
  const inventario = await registerProject(P({
    titulo: 'Sistema web de control de inventario para los laboratorios de cómputo',
    tipo: 'interno',
    departamento: 'Sistemas y Computación',
    area: 'Desarrollo de software',
    carrerasObjetivo: ['TICS'],
    perfilRequerido: 'Desarrollo web (React o similar), bases de datos relacionales y control de versiones con Git.',
    asesorPropuestoId: u.alfonso.id,
    objetivo: 'Desarrollar un sistema web que registre altas, bajas, préstamos y mantenimiento del equipo de los laboratorios de cómputo.',
    planteamiento: 'El inventario se lleva en hojas de cálculo separadas por laboratorio, lo que provoca pérdida de información y equipos sin localizar.',
    justificacion: 'Un registro centralizado reduce el tiempo de auditorías y permite planear el mantenimiento preventivo.',
    actividades: 'Levantamiento de requisitos; diseño de base de datos; desarrollo de módulos de inventario y préstamos; pruebas con encargados de laboratorio; capacitación.',
    resultadosEsperados: 'Sistema en operación con el inventario completo de tres laboratorios y manual de usuario.',
  }), u.alfonso);
  await transition(inventario.id, 'publicar', u.alfonso);
  await postular(inventario, u.ana, 'He desarrollado aplicaciones con React y me interesa trabajar con usuarios reales.');

  // 2. Registrado (borrador del docente).
  await registerProject(P({
    titulo: 'Aplicación móvil para el seguimiento de residencias profesionales',
    tipo: 'interno',
    departamento: 'Sistemas y Computación',
    area: 'Desarrollo de software',
    carrerasObjetivo: ['TICS', 'Gestión Empresarial'],
    perfilRequerido: 'Desarrollo de aplicaciones móviles, diseño de experiencia de usuario y consumo de APIs.',
    numEstudiantes: 3,
    asesorPropuestoId: u.alfonso.id,
    objetivo: 'Crear una aplicación móvil para que los residentes reporten avances y los asesores los revisen.',
    planteamiento: 'Los reportes de avance se entregan en papel o por correo, lo que dificulta su seguimiento.',
    justificacion: 'Digitalizar los reportes mejora la comunicación entre residente, asesor interno y asesor externo.',
    actividades: 'Análisis de requisitos; prototipo; desarrollo de la app; pruebas piloto con un grupo de residentes.',
    resultadosEsperados: 'Aplicación publicada en modo de prueba y reporte de la prueba piloto.',
  }), u.alfonso);

  // 3. En revisión académica (Gestión Empresarial / Administración).
  const ventanilla = await registerProject(P({
    titulo: 'Rediseño del proceso de atención en ventanilla de Servicios Escolares',
    tipo: 'interno',
    departamento: 'Ciencias Económico-Administrativas',
    area: 'Calidad y mejora continua',
    carrerasObjetivo: ['Gestión Empresarial', 'Administración de Empresas'],
    perfilRequerido: 'Mapeo de procesos, manufactura esbelta aplicada a servicios y análisis estadístico básico.',
    asesorPropuestoId: u.cayetano.id,
    objetivo: 'Reducir en 30 % el tiempo de espera de los trámites más frecuentes en ventanilla.',
    planteamiento: 'En periodos de inscripción se forman filas largas y los trámites se repiten por falta de información.',
    justificacion: 'Mejorar la atención beneficia a toda la comunidad estudiantil y libera tiempo del personal.',
    actividades: 'Mapeo del proceso actual; toma de tiempos; propuesta de mejora; prueba piloto; medición de resultados.',
    resultadosEsperados: 'Manual del proceso rediseñado y reporte de la reducción de tiempos.',
  }), u.cayetano);
  await transition(ventanilla.id, 'publicar', u.cayetano);
  await postular(ventanilla, u.luis, 'Me interesa la mejora de procesos y ya apliqué 5S en mis prácticas.');
  await postular(ventanilla, u.ricardo, 'Quiero aportar en la parte de atención al cliente.');
  await transition(ventanilla.id, 'iniciar_revision', u.jefatura);

  // 4. Aprobado, listo para asignar (Electrónica / Mecánica).
  const energia = await registerProject(P({
    titulo: 'Tablero de indicadores de consumo energético del campus',
    tipo: 'interno',
    departamento: 'Eléctrica y Electrónica',
    area: 'Energía y mantenimiento',
    carrerasObjetivo: ['Electrónica', 'Mecánica'],
    perfilRequerido: 'Medición eléctrica, sensores, adquisición de datos y visualización.',
    asesorPropuestoId: u.rosendo.id,
    objetivo: 'Medir y visualizar el consumo eléctrico de los edificios del campus para detectar oportunidades de ahorro.',
    planteamiento: 'El instituto solo conoce su consumo total por el recibo mensual, sin detalle por edificio.',
    justificacion: 'Conocer el consumo por edificio permite priorizar inversiones en eficiencia energética.',
    actividades: 'Instalación de medidores; registro de datos; construcción del tablero; propuesta de medidas de ahorro.',
    resultadosEsperados: 'Tablero en línea con datos de al menos dos edificios y reporte de ahorro estimado.',
  }), u.rosendo);
  await transition(energia.id, 'publicar', u.rosendo);
  await postular(energia, u.carlos, 'Trabajo con microcontroladores y sensores de corriente.');
  await postular(energia, u.sofia, 'Me interesa la eficiencia energética en instalaciones.');
  await transition(energia.id, 'iniciar_revision', u.jefatura);
  await transition(energia.id, 'aprobar', u.jefatura, { observaciones: 'Aprobado en reunión de academia.' });

  // 5. Asignado (Acuicultura / Electrónica).
  const estanques = await registerProject(P({
    titulo: 'Monitoreo de la calidad del agua en estanques acuícolas',
    tipo: 'interno',
    departamento: 'Ciencias del Mar',
    area: 'Acuicultura y pesca',
    carrerasObjetivo: ['Acuicultura', 'Electrónica'],
    perfilRequerido: 'Parámetros fisicoquímicos del agua, manejo de estanques y registro de datos.',
    numEstudiantes: 1,
    asesorPropuestoId: u.tomas.id,
    objetivo: 'Registrar oxígeno disuelto, temperatura y pH en los estanques del módulo acuícola para prevenir mortandad.',
    planteamiento: 'Las mediciones se hacen a mano una vez al día y no detectan caídas de oxígeno nocturnas.',
    justificacion: 'Detectar a tiempo las variaciones mejora la supervivencia y la producción del módulo.',
    actividades: 'Selección de sensores; instalación; protocolo de medición; análisis de datos de un ciclo de cultivo.',
    resultadosEsperados: 'Bitácora digital de un ciclo completo y protocolo de respuesta ante alertas.',
  }), u.tomas);
  await transition(estanques.id, 'publicar', u.tomas);
  await postular(estanques, u.fernanda, 'Participé en el último ciclo de cultivo del módulo acuícola.');
  await transition(estanques.id, 'iniciar_revision', u.jefatura);
  await transition(estanques.id, 'aprobar', u.jefatura);
  await transition(estanques.id, 'asignar', u.jefatura, { asesorId: u.tomas.id, estudianteIds: [u.fernanda.id] });

  // 6. Canalizado: flujo interno completo (Mecánica, periodo anterior).
  const taller = await registerProject(P({
    titulo: 'Programa de mantenimiento preventivo del taller de máquinas-herramienta',
    tipo: 'interno',
    departamento: 'Metal-Mecánica',
    area: 'Energía y mantenimiento',
    periodo: '2026-1',
    carrerasObjetivo: ['Mecánica'],
    perfilRequerido: 'Mantenimiento industrial, interpretación de manuales técnicos y elaboración de bitácoras.',
    numEstudiantes: 1,
    asesorPropuestoId: u.beatriz.id,
    objetivo: 'Diseñar e implementar el programa de mantenimiento preventivo de tornos y fresadoras del taller.',
    planteamiento: 'Las máquinas solo reciben mantenimiento cuando fallan, lo que interrumpe las prácticas.',
    justificacion: 'Un programa preventivo alarga la vida del equipo y asegura las prácticas de los estudiantes.',
    actividades: 'Inventario del equipo; diagnóstico; calendario de mantenimiento; fichas técnicas; capacitación.',
    resultadosEsperados: 'Programa anual de mantenimiento y fichas técnicas de cada máquina.',
  }), u.beatriz);
  await transition(taller.id, 'publicar', u.beatriz);
  await postular(taller, u.jesus, 'Tengo experiencia operando y dando mantenimiento a tornos.');
  await transition(taller.id, 'iniciar_revision', u.jefatura);
  await transition(taller.id, 'aprobar', u.jefatura);
  await transition(taller.id, 'asignar', u.jefatura, { asesorId: u.beatriz.id, estudianteIds: [u.jesus.id] });
  await transition(taller.id, 'canalizar', u.jefatura);

  // 7. Externo recién registrado, pendiente de Vinculación (Química).
  await registerProject(P({
    titulo: 'Caracterización de aguas residuales de la planta procesadora',
    tipo: 'externo',
    organismo: u.agro.organismo,
    departamento: 'Química y Bioquímica',
    area: 'Medio ambiente',
    carrerasObjetivo: ['Química'],
    perfilRequerido: 'Análisis fisicoquímicos de agua, manejo de laboratorio y conocimiento de normas ambientales mexicanas.',
    numEstudiantes: 1,
    asesorPropuestoId: u.margarita.id,
    objetivo: 'Caracterizar las aguas residuales de la planta y proponer un tratamiento que cumpla la norma vigente.',
    planteamiento: 'La planta necesita conocer la composición de sus descargas para cumplir con la normatividad.',
    justificacion: 'Cumplir la norma evita sanciones y reduce el impacto en el ecosistema local.',
    actividades: 'Muestreo; análisis de laboratorio; comparación con la norma; propuesta de tratamiento.',
    resultadosEsperados: 'Informe de caracterización y propuesta técnica de tratamiento.',
  }), u.agro);

  // 8. Externo publicado: pasó por Vinculación y División (Ferroviaria).
  const via = await registerProject(P({
    titulo: 'Diagnóstico de vía y plan de mantenimiento de un ramal ferroviario',
    tipo: 'externo',
    organismo: u.ferro.organismo,
    departamento: 'Metal-Mecánica',
    area: 'Transporte ferroviario',
    carrerasObjetivo: ['Ferroviaria', 'Mecánica'],
    perfilRequerido: 'Inspección de vía, normatividad ferroviaria y elaboración de programas de mantenimiento.',
    asesorPropuestoId: u.mario.id,
    objetivo: 'Diagnosticar el estado de 5 km de vía y proponer un plan de mantenimiento priorizado.',
    planteamiento: 'El ramal presenta desgaste de durmientes y riel sin un diagnóstico documentado.',
    justificacion: 'Un plan priorizado reduce riesgos de operación y optimiza el presupuesto de mantenimiento.',
    actividades: 'Recorridos de inspección; registro de fallas; clasificación por riesgo; plan de mantenimiento.',
    resultadosEsperados: 'Informe de diagnóstico y plan de mantenimiento a 12 meses.',
  }), u.ferro);
  await transition(via.id, 'revisar_vinculacion', u.vinculacion, { observaciones: 'El organismo cuenta con convenio vigente.' });
  await transition(via.id, 'validar_division', u.division);
  await transition(via.id, 'publicar', u.division);
  await postular(via, u.diego, 'Me interesa la inspección de vía y conozco la normatividad básica.');

  const usuarios = await prisma.user.count();
  const proyectos = await prisma.project.count();
  console.log(`Seed listo: ${usuarios} usuarios y ${proyectos} proyectos.`);
  console.log(`NIP de demo: ${DEMO_NIP} · Contraseña de externos: ${DEMO_PASSWORD_EXTERNO}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
