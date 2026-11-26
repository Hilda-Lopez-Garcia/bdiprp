export function formatFolio(anio, consecutivo) {
  return `ITSAL-${anio}-${String(consecutivo).padStart(4, '0')}`;
}

/**
 * Reserva el siguiente folio del año. Debe llamarse dentro de una
 * transacción (`tx`) para que el consecutivo nunca se repita.
 */
export async function nextFolio(tx, anio = new Date().getFullYear()) {
  const contador = await tx.folioCounter.upsert({
    where: { anio },
    create: { anio, ultimo: 1 },
    update: { ultimo: { increment: 1 } },
  });
  return formatFolio(anio, contador.ultimo);
}
