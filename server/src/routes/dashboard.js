import { Router } from 'express';
import ExcelJS from 'exceljs';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ROLES as R } from '../domain/constants.js';
import { calcularDashboard } from '../services/dashboardStats.js';

const router = Router();
router.use(requireAuth, requireRole(R.JEFATURA, R.VINCULACION, R.DIVISION));

router.get('/', async (_req, res) => {
  const { filas, ...resto } = await calcularDashboard();
  res.json({ data: resto });
});

function tabla(hoja, titulo, filas) {
  const t = hoja.addRow([titulo]);
  t.font = { bold: true, size: 12 };
  const enc = hoja.addRow(['Concepto', 'Total']);
  enc.font = { bold: true };
  filas.forEach((f) => hoja.addRow([f.etiqueta, f.total]));
  hoja.addRow([]);
}

router.get('/excel', async (_req, res) => {
  const d = await calcularDashboard();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Banco de Proyectos ITSAL';

  const resumen = wb.addWorksheet('Resumen');
  resumen.columns = [{ width: 40 }, { width: 14 }];
  const r = d.resumen;
  tabla(resumen, 'Indicadores generales', [
    { etiqueta: 'Total de proyectos', total: r.totalProyectos },
    { etiqueta: 'Publicados', total: r.publicados },
    { etiqueta: 'En proceso de revision', total: r.enProceso },
    { etiqueta: 'Asignados o canalizados', total: r.asignados },
    { etiqueta: 'Rechazados', total: r.rechazados },
    { etiqueta: 'Postulaciones', total: r.totalPostulaciones },
    { etiqueta: 'Estudiantes asignados', total: r.estudiantesAsignados },
    { etiqueta: 'Plazas ofrecidas', total: r.plazasOfrecidas },
  ]);
  tabla(resumen, 'Proyectos por estado', d.porEstado);
  tabla(resumen, 'Proyectos por tipo', d.porTipo);
  tabla(resumen, 'Proyectos por periodo', d.porPeriodo);
  tabla(resumen, 'Proyectos por departamento', d.porDepartamento);
  tabla(resumen, 'Proyectos por carrera', d.porCarrera);
  tabla(resumen, 'Proyectos por organismo', d.porOrganismo);

  const hoja = wb.addWorksheet('Proyectos');
  hoja.columns = [
    { header: 'Folio', key: 'folio', width: 18 },
    { header: 'Titulo', key: 'titulo', width: 50 },
    { header: 'Tipo', key: 'tipo', width: 10 },
    { header: 'Departamento u organismo', key: 'origen', width: 34 },
    { header: 'Area', key: 'area', width: 28 },
    { header: 'Carreras', key: 'carreras', width: 34 },
    { header: 'Periodo', key: 'periodo', width: 10 },
    { header: 'Estado', key: 'estadoEtiqueta', width: 24 },
    { header: 'Plazas', key: 'plazas', width: 8 },
    { header: 'Postulaciones', key: 'postulaciones', width: 14 },
    { header: 'Asignados', key: 'asignados', width: 11 },
    { header: 'Asesor', key: 'asesor', width: 24 },
    { header: 'Registrado por', key: 'registradoPor', width: 26 },
  ];
  hoja.getRow(1).font = { bold: true };
  d.filas.forEach((f) => hoja.addRow({ ...f, carreras: f.carreras.join(', ') }));

  const buffer = await wb.xlsx.writeBuffer();
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="dashboard-bdiprp.xlsx"');
  res.send(Buffer.from(buffer));
});

export default router;