import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  carreraCompatible,
  motivoNoPostulable,
  ESTADOS_ABIERTOS,
} from '../src/services/applications.js';

const proyecto = (extra = {}) => ({
  estado: 'publicado',
  carrerasObjetivo: JSON.stringify(['TICS', 'Gestión Empresarial']),
  ...extra,
});
const ana = { id: 1, rol: 'estudiante', carrera: 'TICS' };
const maria = { id: 2, rol: 'estudiante', carrera: 'Química' };

test('la carrera debe estar entre las del proyecto', () => {
  assert.equal(carreraCompatible(proyecto(), ana), true);
  assert.equal(carreraCompatible(proyecto(), maria), false);
  assert.equal(carreraCompatible({ carrerasObjetivo: ['Química'] }, maria), true);
  assert.equal(carreraCompatible(proyecto(), { ...ana, carrera: null }), false);
});

test('motivos para no poder postularse', () => {
  assert.equal(motivoNoPostulable(proyecto(), ana), null);
  assert.equal(motivoNoPostulable(proyecto(), maria).status, 403);
  assert.equal(motivoNoPostulable(proyecto(), null).status, 401);
  assert.equal(motivoNoPostulable(proyecto(), { id: 9, rol: 'docente' }).status, 403);
  assert.equal(motivoNoPostulable(proyecto(), ana, [{ estudianteId: 1 }]).status, 409);
});

test('solo publicado y aprobado reciben postulaciones', () => {
  assert.deepEqual(ESTADOS_ABIERTOS, ['publicado', 'aprobado']);
  assert.equal(motivoNoPostulable(proyecto({ estado: 'aprobado' }), ana), null);
  for (const estado of ['registrado', 'en_revision_academica', 'asignado', 'canalizado', 'rechazado']) {
    assert.equal(motivoNoPostulable(proyecto({ estado }), ana).status, 409);
  }
});