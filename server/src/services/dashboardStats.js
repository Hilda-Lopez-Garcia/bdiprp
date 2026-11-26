import { prisma } from '../db.js';
import { ESTADOS as E, ESTADO_LABELS, TIPO_LABELS } from '../domain/constants.js';
import { parseCarreras } from './projectSerializer.js';

function agrupar(valores) {
  const mapa = new Map();
  valores.forEach((v) => {
    const k = v || 'Sin dato';
    mapa.set(k, (mapa.get(k) || 0) + 1);
  });
  return [...mapa.entries()]
    .map(([etiqueta, total]) => ({ etiqueta, total }))
    .sort((a, b) => b.total - a.total);
}

export async function calcularDashboard() {
  const proyectos = await prisma.project.findMany({
    include: {
      postulaciones: { select: { estado: true } },
      creadoPor: true,
      asesorAsignado: true,
    },
    orderBy: { createdAt: 'asc' },
  });

  const filas = proyectos.map((p) => {
    const aceptadas = p.postulaciones.filter((a) => a.estado === 'aceptada').length;
    return {
      folio: p.folio,
      titulo: p.titulo,
      tipo: TIPO_LABELS[p.tipo] || p.tipo,
      origen: p.tipo === 'externo' ? p.organismo : p.departamento,
      departamento: p.departamento,
      organismo: p.organismo,
      area: p.area,
      carreras: parseCarreras(p.carrerasObjetivo),
      periodo: p.periodo,
      estado: p.estado,
      estadoEtiqueta: ESTADO_LABELS[p.estado] || p.estado,
      plazas: p.numEstudiantes,
      postulaciones: p.postulaciones.length,
      asignados: aceptadas,
      asesor: p.asesorAsignado ? p.asesorAsignado.nombre : '',
      registradoPor: p.creadoPor ? p.creadoPor.nombre : '',
    };
  });

  const cuenta = (...estados) => filas.filter((f) => estados.includes(f.estado)).length;

  const resumen = {
    totalProyectos: filas.length,
    publicados: cuenta(E.PUBLICADO),
    enProceso: cuenta(E.EN_REVISION, E.APROBADO),
    asignados: cuenta(E.ASIGNADO, E.CANALIZADO),
    rechazados: cuenta(E.RECHAZADO),
    totalPostulaciones: filas.reduce((s, f) => s + f.postulaciones, 0),
    estudiantesAsignados: filas.reduce((s, f) => s + f.asignados, 0),
    plazasOfrecidas: filas.filter((f) => f.estado !== E.RECHAZADO).reduce((s, f) => s + f.plazas, 0),
  };

  const porEstado = Object.values(E).map((clave) => ({
    etiqueta: ESTADO_LABELS[clave],
    total: filas.filter((f) => f.estado === clave).length,
  }));

  return {
    resumen,
    porEstado,
    porTipo: agrupar(filas.map((f) => f.tipo)),
    porPeriodo: agrupar(filas.map((f) => f.periodo)),
    porDepartamento: agrupar(filas.filter((f) => f.departamento).map((f) => f.departamento)),
    porCarrera: agrupar(filas.flatMap((f) => f.carreras)),
    porOrganismo: agrupar(filas.filter((f) => f.organismo).map((f) => f.organismo)),
    filas,
  };
}