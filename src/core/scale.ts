/** Round axis ticks: returns values from 0 up to a "nice" top that is at least `max`. */
export function niceTicks(max: number, target = 5): number[] {
  if (!(max > 0)) return [0, 1];
  const rough = max / target;
  const pow = Math.pow(10, Math.floor(Math.log10(rough)));
  const frac = rough / pow;
  const step = (frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10) * pow;
  const ticks: number[] = [];
  for (let v = 0; v < max + step * 0.999; v += step) ticks.push(Math.round(v / step) * step);
  // Stop at the first tick that covers max.
  const end = ticks.findIndex((t) => t >= max);
  return end === -1 ? ticks : ticks.slice(0, end + 1);
}
