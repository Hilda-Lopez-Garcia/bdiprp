import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';

const fecha = (d) =>
  new Date(d).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

/** Genera el PDF de la constancia y lo devuelve como Buffer. */
export async function generarConstanciaPdf({ proyecto, constancia, urlVerificacion }) {
  const qr = await QRCode.toBuffer(urlVerificacion, { width: 220, margin: 1 });

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 56 });
    const partes = [];
    doc.on('data', (c) => partes.push(c));
    doc.on('end', () => resolve(Buffer.concat(partes)));
    doc.on('error', reject);

    const campo = (etiqueta, valor) => {
      doc.font('Helvetica-Bold').fontSize(9).fillColor('#475569').text(etiqueta.toUpperCase());
      doc.font('Helvetica').fontSize(12).fillColor('#0f172a').text(valor || '-');
      doc.moveDown(0.6);
    };

    doc.font('Helvetica').fontSize(11).fillColor('#475569')
      .text('Instituto Tecnológico de Salina Cruz', { align: 'center' });
    doc.moveDown(0.3).font('Helvetica-Bold').fontSize(20).fillColor('#0f172a')
      .text('Constancia de asignación de proyecto', { align: 'center' });
    doc.moveDown(0.2).font('Helvetica').fontSize(10).fillColor('#475569')
      .text('Banco Digital Inteligente de Proyectos de Residencia Profesional', { align: 'center' });
    doc.moveDown(1.5);

    const origen = proyecto.tipo === 'externo' ? proyecto.organismo : proyecto.departamento;
    const estudiantes = proyecto.postulaciones
      .map((a) => a.estudiante.nombre + ' (' + a.estudiante.carrera + ')')
      .join('\n');

    campo('Folio del proyecto', proyecto.folio);
    campo('Título', proyecto.titulo);
    campo(proyecto.tipo === 'externo' ? 'Organismo' : 'Departamento', origen);
    campo('Periodo', proyecto.periodo);
    campo('Asesor', proyecto.asesorAsignado ? proyecto.asesorAsignado.nombre : 'Por asignar');
    campo('Estudiantes asignados', estudiantes);
    campo('Fecha de emisión', fecha(constancia.emitidaEn));

    const y = doc.y + 12;
    doc.image(qr, 56, y, { width: 110 });
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0f172a')
      .text('Verifica la autenticidad de este documento', 184, y + 6, { width: 370 });
    doc.font('Helvetica').fontSize(10).fillColor('#475569')
      .text('Escanea el código QR o entra a:', 184, doc.y + 4, { width: 370 });
    doc.fillColor('#0f766e').text(urlVerificacion, 184, doc.y + 2, { width: 370 });
    doc.fillColor('#0f172a').font('Helvetica-Bold')
      .text('Código: ' + constancia.codigo, 184, doc.y + 8, { width: 370 });

    doc.end();
  });
}