import test from 'node:test';
import assert from 'node:assert/strict';
import { afinidadPorPalabras } from '../src/services/ai/keywordFallback.js';

const proyecto = {
  titulo: 'Sistema web de inventarios',
  area: 'Desarrollo de software',
  perfilRequerido: 'Conocimientos de React y bases de datos',
  objetivo: 'Controlar el inventario',
  actividades: 'Desarrollar el sistema',
};

test('suma puntos y explica cuando el perfil coincide', () => {
  const est = { carrera: 'TICS', perfil: 'Programación en React y bases de datos' };
  const r = afinidadPorPalabras(est, proyecto, 2);
  assert.ok(r.afinidad >= 60);
  assert.ok(r.razones.some((x) => x.includes('react')));
});

test('afinidad baja cuando no hay coincidencias', () => {
  const est = { carrera: 'TICS', perfil: 'Soldadura y torno' };
  const r = afinidadPorPalabras(est, proyecto, 0);
  assert.equal(r.afinidad, 30);
});