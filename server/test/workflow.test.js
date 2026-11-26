import { test } from 'node:test';
import assert from 'node:assert/strict';
import { availableActions } from '../src/services/projectWorkflow.js';
import { formatFolio } from '../src/services/folio.js';

const docente = { id: 1, rol: 'docente' };
const otroDocente = { id: 2, rol: 'docente' };
const jefatura = { id: 3, rol: 'jefatura' };
const vinculacion = { id: 4, rol: 'vinculacion' };
const division = { id: 5, rol: 'division_estudios' };
const estudiante = { id: 6, rol: 'estudiante' };

const proyecto = (extra = {}) => ({
  id: 10,
  tipo: 'interno',
  estado: 'registrado',
  creadoPorId: docente.id,
  revisadoVinculacion: false,
  validadoDivision: false,
  postulaciones: [],
  ...extra,
});

const claves = (p, u) => availableActions(p, u).map((a) => a.clave);

test('el docente autor puede publicar su proyecto interno', () => {
  assert.ok(claves(proyecto(), docente).includes('publicar'));
});

test('otro docente y el estudiante no pueden publicar', () => {
  assert.ok(!claves(proyecto(), otroDocente).includes('publicar'));
  assert.deepEqual(claves(proyecto(), estudiante), []);
});

test('jefatura avanza el flujo interno paso a paso', () => {
  assert.ok(claves(proyecto({ estado: 'publicado' }), jefatura).includes('iniciar_revision'));
  assert.ok(claves(proyecto({ estado: 'en_revision_academica' }), jefatura).includes('aprobar'));
  assert.ok(!claves(proyecto({ estado: 'publicado' }), jefatura).includes('aprobar'));
});

test('asignar requiere postulaciones pendientes', () => {
  assert.ok(!claves(proyecto({ estado: 'aprobado' }), jefatura).includes('asignar'));
  const conPostulantes = proyecto({ estado: 'aprobado', postulaciones: [{ estudianteId: 6, estado: 'pendiente' }] });
  assert.ok(claves(conPostulantes, jefatura).includes('asignar'));
});

test('solo los internos se canalizan', () => {
  assert.ok(claves(proyecto({ estado: 'asignado' }), jefatura).includes('canalizar'));
  assert.ok(!claves(proyecto({ estado: 'asignado', tipo: 'externo' }), jefatura).includes('canalizar'));
});

test('flujo externo: Vinculación, luego División, luego publicar', () => {
  const ext = proyecto({ tipo: 'externo', creadoPorId: 99 });
  assert.ok(claves(ext, vinculacion).includes('revisar_vinculacion'));
  assert.ok(!claves(ext, division).includes('validar_division'));
  assert.ok(!claves(ext, division).includes('publicar'));

  const revisado = { ...ext, revisadoVinculacion: true };
  assert.ok(claves(revisado, division).includes('validar_division'));
  assert.ok(!claves(revisado, division).includes('publicar'));

  const validado = { ...revisado, validadoDivision: true };
  assert.ok(claves(validado, division).includes('publicar'));
  assert.ok(!claves(validado, jefatura).includes('publicar'));
});

test('rechazar exige observaciones', () => {
  const rechazar = availableActions(proyecto({ estado: 'publicado' }), jefatura).find((a) => a.clave === 'rechazar');
  assert.equal(rechazar.requiereObservaciones, true);
});

test('formato de folio', () => {
  assert.equal(formatFolio(2026, 1), 'ITSAL-2026-0001');
  assert.equal(formatFolio(2026, 123), 'ITSAL-2026-0123');
});
