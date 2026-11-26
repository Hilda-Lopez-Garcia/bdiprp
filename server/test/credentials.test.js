import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_INTENTOS,
  estaBloqueado,
  parseIdentificador,
  registrarFallo,
  tipoCredencial,
  validarCredencial,
} from '../src/services/credentials.js';

const DOM = 'salinacruz.tecnm.mx';

test('matrícula en sus tres formas se normaliza igual', () => {
  const esperado = { tipo: 'matricula', valor: 'L231020101' };
  assert.deepEqual(parseIdentificador('L231020101', DOM), esperado);
  assert.deepEqual(parseIdentificador(' l231020101 ', DOM), esperado);
  assert.deepEqual(parseIdentificador('231020101', DOM), esperado);
  assert.deepEqual(parseIdentificador('L231020101@SalinaCruz.TecNM.mx', DOM), esperado);
});

test('correo institucional de personal y correo externo se tratan como email', () => {
  assert.deepEqual(parseIdentificador('alfonso.escobar@salinacruz.tecnm.mx', DOM), {
    tipo: 'email', valor: 'alfonso.escobar@salinacruz.tecnm.mx',
  });
  assert.deepEqual(parseIdentificador('Contacto@AgroIstmo.test', DOM), { tipo: 'email', valor: 'contacto@agroistmo.test' });
});

test('matrícula con otro dominio no cuenta como matrícula', () => {
  assert.equal(parseIdentificador('L231020101@gmail.com', DOM).tipo, 'email');
});

test('entradas inválidas', () => {
  assert.equal(parseIdentificador('', DOM), null);
  assert.equal(parseIdentificador('hola', DOM), null);
  assert.equal(parseIdentificador('L123', DOM), null);
});

test('NIP de 4 dígitos para cuentas institucionales, contraseña para externos', () => {
  assert.equal(tipoCredencial('estudiante'), 'nip');
  assert.equal(tipoCredencial('jefatura'), 'nip');
  assert.equal(tipoCredencial('externo'), 'password');
  assert.equal(validarCredencial('estudiante', '2026'), null);
  assert.ok(validarCredencial('estudiante', '123'));
  assert.ok(validarCredencial('estudiante', '12a4'));
  assert.ok(validarCredencial('docente', '12345'));
  assert.equal(validarCredencial('externo', 'Istmo2026'), null);
  assert.ok(validarCredencial('externo', 'corta'));
});

test('bloqueo temporal al llegar al máximo de intentos', () => {
  const ahora = new Date('2026-11-26T12:00:00Z');
  let user = { intentosFallidos: 0, bloqueadoHasta: null };
  for (let i = 1; i < MAX_INTENTOS; i++) {
    user = { ...user, ...registrarFallo(user, ahora) };
    assert.equal(user.intentosFallidos, i);
    assert.equal(estaBloqueado(user, ahora), false);
  }
  user = { ...user, ...registrarFallo(user, ahora) };
  assert.equal(estaBloqueado(user, ahora), true);
  assert.equal(estaBloqueado(user, new Date(ahora.getTime() + 16 * 60000)), false);
});
