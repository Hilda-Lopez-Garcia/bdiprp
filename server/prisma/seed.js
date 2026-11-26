// Datos de demostración. Los proyectos avanzan usando el mismo servicio de
// flujo que la API, así el historial de revisiones queda coherente.
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db.js';
import { registerProject, transition } from '../src/services/projectWorkflow.js';

export const DEMO_PASSWORD = 'demo2026';

const USUARIOS = [
  { clave: 'ana', nombre: 'Ana Martínez Cruz', email: 'estudiante@itsal.test', rol: 'estudiante', carrera: 'Ingeniería en Sistemas Computacionales', perfil: 'Desarrollo web con React y Node.js, bases de datos SQL, diseño de interfaces.' },
  { clave: 'carlos', nombre: 'Carlos Ruiz Toledo', email: 'carlos@itsal.test', rol: 'estudiante', carrera: 'Ingeniería en Sistemas Computacionales', perfil: 'Python, redes, Internet de las cosas, microcontroladores.' },
  { clave: 'luis', nombre: 'Luis Hernández Vásquez', email: 'luis@itsal.test', rol: 'estudiante', carrera: 'Ingeniería Industrial', perfil: 'Manufactura esbelta, control estadístico de calidad, Excel avanzado.' },
  { clave: 'sofia', nombre: 'Sofía Jiménez Orozco', email: 'sofia@itsal.test', rol: 'estudiante', carrera: 'Ingeniería Electromecánica', perfil: 'Mantenimiento industrial, sensores, eficiencia energética.' },
  { clave: 'maria', nombre: 'María Gómez Santiago', email: 'maria@itsal.test', rol: 'estudiante', carrera: 'Ingeniería Química', perfil: 'Análisis de laboratorio, tratamiento de aguas, normatividad ambiental.' },
  { clave: 'diego', nombre: 'Diego López Matus', email: 'diego@itsal.test', rol: 'estudiante', carrera: 'Ingeniería Civil', perfil: 'Diseño estructural, AutoCAD, presupuestos de obra.' },
  { clave: 'laura', nombre: 'Mtra. Laura Sánchez Pineda', email: 'docente@itsal.test', rol: 'docente', departamento: 'Sistemas y Computación' },
  { clave: 'roberto', nombre: 'Ing. Roberto Díaz Castillejos', email: 'roberto@itsal.test', rol: 'docente', departamento: 'Ingeniería Industrial' },
  { clave: 'jefatura', nombre: 'Mtro. Jorge Ramírez Luis', email: 'jefatura@itsal.test', rol: 'jefatura', departamento: 'Sistemas y Computación' },
  { clave: 'vinculacion', nombre: 'Lic. Patricia Morales Ríos', email: 'vinculacion@itsal.test', rol: 'vinculacion' },
  { clave: 'division', nombre: 'Mtra. Elena Castillo Reyes', email: 'division@itsal.test', rol: 'division_estudios' },
  { clave: 'agro', nombre: 'Ing. Fernando Ortiz', email: 'externo@itsal.test', rol: 'externo', organismo: 'Agroindustrias del Istmo S.A. de C.V.' },
  { clave: 'constructora', nombre: 'Arq. Valeria Nolasco', email: 'constructora@itsal.test', rol: 'externo', organismo: 'Constructora Istmeña (demo)' },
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
  // Limpieza en orden de dependencias (permite correr el seed varias veces).
  await prisma.certificate.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.revision.deleteMany();
  await prisma.application.deleteMany();
  await prisma.attachment.deleteMany();
  await prisma.project.deleteMany();
  await prisma.folioCounter.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const u = {};
  for (const { clave, ...datos } of USUARIOS) {
    u[clave] = await prisma.user.create({ data: { ...datos, passwordHash } });
  }

  const postular = (proyecto, estudiante, motivacion) =>
    prisma.application.create({
      data: { projectId: proyecto.id, estudianteId: estudiante.id, motivacion },
    });

  // 1. Publicado, con postulaciones abiertas.
  const inventario = await registerProject(P({
    titulo: 'Sistema web de control de inventario para los laboratorios de cómputo',
    tipo: 'interno',
    departamento: 'Sistemas y Computación',
    area: 'Desarrollo de software',
    carrerasObjetivo: ['Ingeniería en Sistemas Computacionales'],
    perfilRequerido: 'Conocimientos de desarrollo web (React o similar), bases de datos relacionales y control de versiones con Git.',
    asesorPropuestoId: u.laura.id,
    objetivo: 'Desarrollar un sistema web que registre altas, bajas, préstamos y mantenimiento del equipo de los laboratorios de cómputo.',
    planteamiento: 'El inventario se lleva en hojas de cálculo separadas por laboratorio, lo que provoca pérdida de información y equipos sin localizar.',
    justificacion: 'Un registro centralizado reduce el tiempo de auditorías y permite planear el mantenimiento preventivo.',
    actividades: 'Levantamiento de requisitos; diseño de base de datos; desarrollo de módulos de inventario y préstamos; pruebas con encargados de laboratorio; capacitación.',
    resultadosEsperados: 'Sistema en operación con el inventario completo de tres laboratorios y manual de usuario.',
  }), u.laura);
  await transition(inventario.id, 'publicar', u.laura);
  await postular(inventario, u.ana, 'He desarrollado aplicaciones con React y me interesa trabajar con usuarios reales.');
  await postular(inventario, u.carlos, 'Tengo experiencia con bases de datos y me gustaría aplicar lo aprendido.');

  // 2. Registrado (borrador del docente).
  await registerProject(P({
    titulo: 'Aplicación móvil para el seguimiento de residencias profesionales',
    tipo: 'interno',
    departamento: 'Sistemas y Computación',
    area: 'Desarrollo de software',
    carrerasObjetivo: ['Ingeniería en Sistemas Computacionales', 'Ingeniería en Gestión Empresarial'],
    perfilRequerido: 'Desarrollo de aplicaciones móviles, diseño de experiencia de usuario y consumo de APIs.',
    numEstudiantes: 3,
    asesorPropuestoId: u.laura.id,
    objetivo: 'Crear una aplicación móvil para que los residentes reporten avances y los asesores los revisen.',
    planteamiento: 'Los reportes de avance se entregan en papel o por correo, lo que dificulta su seguimiento.',
    justificacion: 'Digitalizar los reportes mejora la comunicación entre residente, asesor interno y asesor externo.',
    actividades: 'Análisis de requisitos; prototipo; desarrollo de la app; pruebas piloto con un grupo de residentes.',
    resultadosEsperados: 'Aplicación publicada en modo de prueba y reporte de la prueba piloto.',
  }), u.laura);

  // 3. En revisión académica.
  const lean = await registerProject(P({
    titulo: 'Optimización de la línea de empaque mediante herramientas de manufactura esbelta',
    tipo: 'interno',
    departamento: 'Ingeniería Industrial',
    area: 'Calidad y mejora continua',
    carrerasObjetivo: ['Ingeniería Industrial', 'Ingeniería en Gestión Empresarial'],
    perfilRequerido: 'Manufactura esbelta (VSM, 5S, SMED), estudio del trabajo y análisis estadístico.',
    asesorPropuestoId: u.roberto.id,
    objetivo: 'Reducir en 15 % el tiempo de ciclo de la línea de empaque del taller de procesos.',
    planteamiento: 'La línea presenta tiempos muertos y cuellos de botella que no se han medido.',
    justificacion: 'La mejora sirve como caso de estudio para prácticas de la carrera y se puede replicar en empresas de la región.',
    actividades: 'Mapeo del flujo de valor; toma de tiempos; implementación de 5S y SMED; medición de resultados.',
    resultadosEsperados: 'Reporte técnico con la reducción lograda y estándares de trabajo documentados.',
  }), u.roberto);
  await transition(lean.id, 'publicar', u.roberto);
  await postular(lean, u.luis, 'Cursé la especialidad en manufactura esbelta y quiero aplicarla en un caso real.');
  await transition(lean.id, 'iniciar_revision', u.jefatura);

  // 4. Aprobado, listo para asignar.
  const energia = await registerProject(P({
    titulo: 'Tablero de indicadores de consumo energético del campus',
    tipo: 'interno',
    departamento: 'Metal-Mecánica',
    area: 'Energía y mantenimiento',
    carrerasObjetivo: ['Ingeniería Electromecánica', 'Ingeniería en Sistemas Computacionales'],
    perfilRequerido: 'Medición eléctrica, sensores, análisis de datos y visualización.',
    asesorPropuestoId: u.roberto.id,
    objetivo: 'Medir y visualizar el consumo eléctrico de los edificios del campus para detectar oportunidades de ahorro.',
    planteamiento: 'El instituto solo conoce su consumo total por el recibo mensual, sin detalle por edificio.',
    justificacion: 'Conocer el consumo por edificio permite priorizar inversiones en eficiencia energética.',
    actividades: 'Instalación de medidores; registro de datos; construcción del tablero; propuesta de medidas de ahorro.',
    resultadosEsperados: 'Tablero en línea con datos de al menos dos edificios y reporte de ahorro estimado.',
  }), u.roberto);
  await transition(energia.id, 'publicar', u.roberto);
  await postular(energia, u.sofia, 'Me interesa la eficiencia energética y tengo experiencia con sensores.');
  await postular(energia, u.carlos, 'Puedo aportar en la parte de adquisición y visualización de datos.');
  await transition(energia.id, 'iniciar_revision', u.jefatura);
  await transition(energia.id, 'aprobar', u.jefatura, { observaciones: 'Aprobado en reunión de academia.' });

  // 5. Asignado.
  const iot = await registerProject(P({
    titulo: 'Plataforma IoT para el monitoreo de la calidad del aire en aulas',
    tipo: 'interno',
    departamento: 'Sistemas y Computación',
    area: 'Redes e infraestructura',
    carrerasObjetivo: ['Ingeniería en Sistemas Computacionales', 'Ingeniería Electromecánica'],
    perfilRequerido: 'Microcontroladores, Python, redes inalámbricas y bases de datos de series de tiempo.',
    numEstudiantes: 1,
    asesorPropuestoId: u.laura.id,
    objetivo: 'Monitorear CO₂, temperatura y humedad en aulas para mejorar la ventilación.',
    planteamiento: 'No existe información sobre la calidad del aire en las aulas con mayor ocupación.',
    justificacion: 'Los datos permiten tomar decisiones de ventilación que benefician la salud de la comunidad.',
    actividades: 'Diseño de nodos sensores; red de comunicación; servidor de datos; tablero de visualización.',
    resultadosEsperados: 'Cinco nodos instalados y tablero con datos en tiempo real.',
  }), u.laura);
  await transition(iot.id, 'publicar', u.laura);
  await postular(iot, u.carlos, 'Trabajo con microcontroladores y Python desde hace dos años.');
  await transition(iot.id, 'iniciar_revision', u.jefatura);
  await transition(iot.id, 'aprobar', u.jefatura);
  await transition(iot.id, 'asignar', u.jefatura, { asesorId: u.laura.id, estudianteIds: [u.carlos.id] });

  // 6. Canalizado (flujo interno completo).
  const expedientes = await registerProject(P({
    titulo: 'Digitalización de expedientes del Departamento de Servicios Escolares',
    tipo: 'interno',
    departamento: 'Ciencias Económico-Administrativas',
    area: 'Administración y finanzas',
    periodo: '2026-1',
    carrerasObjetivo: ['Ingeniería en Gestión Empresarial', 'Contador Público'],
    perfilRequerido: 'Gestión documental, organización de procesos administrativos y manejo de hojas de cálculo.',
    numEstudiantes: 1,
    asesorPropuestoId: u.roberto.id,
    objetivo: 'Diseñar e implementar un proceso de digitalización y resguardo de expedientes estudiantiles.',
    planteamiento: 'Los expedientes en papel ocupan espacio y su consulta es lenta.',
    justificacion: 'La digitalización agiliza los trámites y protege la información.',
    actividades: 'Diagnóstico del archivo; clasificación; digitalización; manual de procedimiento.',
    resultadosEsperados: 'Procedimiento documentado y 2 000 expedientes digitalizados.',
  }), u.roberto);
  await transition(expedientes.id, 'publicar', u.roberto);
  await postular(expedientes, u.luis, 'Me interesa la mejora de procesos administrativos.');
  await transition(expedientes.id, 'iniciar_revision', u.jefatura);
  await transition(expedientes.id, 'aprobar', u.jefatura);
  await transition(expedientes.id, 'asignar', u.jefatura, { asesorId: u.roberto.id, estudianteIds: [u.luis.id] });
  await transition(expedientes.id, 'canalizar', u.jefatura);

  // 7. Externo recién registrado (pendiente de Vinculación).
  await registerProject(P({
    titulo: 'Caracterización de aguas residuales de la planta procesadora',
    tipo: 'externo',
    organismo: u.agro.organismo,
    departamento: 'Ingeniería Química y Bioquímica',
    area: 'Medio ambiente',
    carrerasObjetivo: ['Ingeniería Química'],
    perfilRequerido: 'Análisis fisicoquímicos de agua, manejo de laboratorio y conocimiento de normas ambientales mexicanas.',
    numEstudiantes: 1,
    objetivo: 'Caracterizar las aguas residuales de la planta y proponer un tratamiento que cumpla la norma vigente.',
    planteamiento: 'La planta necesita conocer la composición de sus descargas para cumplir con la normatividad.',
    justificacion: 'Cumplir la norma evita sanciones y reduce el impacto en el ecosistema local.',
    actividades: 'Muestreo; análisis de laboratorio; comparación con la norma; propuesta de tratamiento.',
    resultadosEsperados: 'Informe de caracterización y propuesta técnica de tratamiento.',
  }), u.agro);

  // 8. Externo publicado (pasó por Vinculación y División).
  const nave = await registerProject(P({
    titulo: 'Diseño estructural de una nave industrial de almacenamiento',
    tipo: 'externo',
    organismo: u.constructora.organismo,
    departamento: 'Ciencias de la Tierra',
    area: 'Construcción e infraestructura',
    carrerasObjetivo: ['Ingeniería Civil', 'Arquitectura'],
    perfilRequerido: 'Análisis y diseño estructural, AutoCAD o Revit, cuantificación de materiales.',
    objetivo: 'Elaborar el proyecto estructural y arquitectónico de una nave de almacenamiento de 1 200 m².',
    planteamiento: 'La empresa requiere ampliar su capacidad de almacenamiento cerca del puerto.',
    justificacion: 'El proyecto permite a los residentes participar en una obra real de la región.',
    actividades: 'Levantamiento del terreno; anteproyecto arquitectónico; cálculo estructural; planos y presupuesto.',
    resultadosEsperados: 'Juego de planos, memoria de cálculo y presupuesto de obra.',
  }), u.constructora);
  await transition(nave.id, 'revisar_vinculacion', u.vinculacion, { observaciones: 'El organismo cuenta con convenio vigente.' });
  await transition(nave.id, 'validar_division', u.division);
  await transition(nave.id, 'publicar', u.division);
  await postular(nave, u.diego, 'Me especializo en diseño estructural y conozco la zona del puerto.');

  const total = await prisma.project.count();
  console.log(`Seed listo: ${USUARIOS.length} usuarios y ${total} proyectos. Contraseña de demo: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
