const AR_OFFSET_MS = 3 * 60 * 60 * 1000; // UTC-3, sin DST
const DIA_MS = 24 * 60 * 60 * 1000;

/**
 * Convierte strings YYYY-MM-DD a un rango de fechas UTC que cubre
 * el día completo en hora de Argentina (America/Argentina/Buenos_Aires).
 *
 * new Date("YYYY-MM-DD") da medianoche UTC; sumamos +3h para alinearlo
 * con medianoche ART. Para "hasta" sumamos además 24h-1ms para incluir
 * todo el día.
 */
export const rangoDiaArgentina = (
  desde?: string,
  hasta?: string
): { gte?: Date; lte?: Date } => {
  const filtro: { gte?: Date; lte?: Date } = {};
  if (desde) filtro.gte = new Date(new Date(desde).getTime() + AR_OFFSET_MS);
  if (hasta) filtro.lte = new Date(new Date(hasta).getTime() + AR_OFFSET_MS + DIA_MS - 1);
  return filtro;
};
