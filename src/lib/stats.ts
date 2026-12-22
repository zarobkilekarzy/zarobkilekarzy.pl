/** Rachunki wspólne dla danych serwisu. */

export function median(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Współczynnik korelacji Pearsona. */
export function pearson(xs: readonly number[], ys: readonly number[]): number {
  const mean = (a: readonly number[]) => a.reduce((s, v) => s + v, 0) / a.length;
  const [mx, my] = [mean(xs), mean(ys)];
  let sxy = 0, sxx = 0, syy = 0;
  for (let k = 0; k < xs.length; k++) {
    sxy += (xs[k] - mx) * (ys[k] - my);
    sxx += (xs[k] - mx) ** 2;
    syy += (ys[k] - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}

/**
 * Zaokrąglenie połówką od zera: 227,35 → 227,4. Samo toFixed i Math.round dają 227,3,
 * bo w zapisie binarnym ta liczba jest odrobinę mniejsza; stąd mały zapas.
 */
export function round(n: number, decimals = 0): number {
  const k = 10 ** decimals;
  return (Math.sign(n) * Math.round(Math.abs(n) * k + 1e-6)) / k;
}
