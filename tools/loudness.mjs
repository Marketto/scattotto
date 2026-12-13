// Volume percepito (LUFS integrato, ITU-R BS.1770-4: filtro K e soglie) e picco di un segnale. Funzioni pure, testate.
// Usate da tools/audio-check.mjs per tenere musica ed effetti allo stesso volume (R16).

/** Coefficienti biquad come in BS.1770 (shelf alto +4 dB e passa-alto), ricalcolati per la frequenza `rate`. */
function biquads(rate) {
  // A 48 kHz i coefficienti esatti della norma; alle altre frequenze ricalcolati (scarto < 0,3 LU).
  if (rate === 48000) return [[1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585], [1, -2, 1, -1.99004745483398, 0.99007225036621]];
  const shelf = (G, Q, fc) => {
    const A = 10 ** (G / 40), w = 2 * Math.PI * fc / rate, a = Math.sin(w) / (2 * Q), c = Math.cos(w);
    const b0 = A * ((A + 1) + (A - 1) * c + 2 * Math.sqrt(A) * a), b1 = -2 * A * ((A - 1) + (A + 1) * c), b2 = A * ((A + 1) + (A - 1) * c - 2 * Math.sqrt(A) * a);
    const a0 = (A + 1) - (A - 1) * c + 2 * Math.sqrt(A) * a, a1 = 2 * ((A - 1) - (A + 1) * c), a2 = (A + 1) - (A - 1) * c - 2 * Math.sqrt(A) * a;
    return [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0];
  };
  const hp = (Q, fc) => {
    const w = 2 * Math.PI * fc / rate, a = Math.sin(w) / (2 * Q), c = Math.cos(w), a0 = 1 + a;
    return [(1 + c) / 2 / a0, -(1 + c) / a0, (1 + c) / 2 / a0, -2 * c / a0, (1 - a) / a0];
  };
  return [shelf(4, 0.7071752369554193, 1681.974450955533), hp(0.5003270373253953, 38.13547087613982)];
}

function filter(x, [b0, b1, b2, a1, a2]) {
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}

/** LUFS integrato di un segnale (array di canali, ciascuno Float32Array/array) campionato a `rate`. -Infinity se muto. */
export function lufs(channels, rate) {
  const [f1, f2] = biquads(rate), k = channels.map(c => filter(filter(c, f1), f2));
  const n = k[0].length, block = Math.min(Math.round(0.4 * rate), n), step = Math.round(0.1 * rate); // suoni < 0,4 s: un blocco solo
  if (!n) return -Infinity;
  const z = [];
  for (let s = 0; s + block <= n; s += step) {
    let sum = 0;
    for (const c of k) { let e = 0; for (let i = s; i < s + block; i++) e += c[i] * c[i]; sum += e / block; }
    z.push(sum);
  }
  const L = v => -0.691 + 10 * Math.log10(v);
  const abs = z.filter(v => L(v) > -70);
  if (!abs.length) return -Infinity;
  const rel = L(abs.reduce((a, b) => a + b, 0) / abs.length) - 10;
  const gated = abs.filter(v => L(v) > rel);
  return L(gated.reduce((a, b) => a + b, 0) / gated.length);
}

/** Picco in dBFS (campioni). */
export function peakDb(channels) {
  let p = 0;
  for (const c of channels) for (const v of c) p = Math.max(p, Math.abs(v));
  return p ? 20 * Math.log10(p) : -Infinity;
}

/** Obiettivi: musica di sottofondo e effetti brevi. Tolleranza ±1,5 LU, picco sotto −1 dBFS. */
export const TARGET = { music: -23, effect: -20, tol: 1.5, peak: -1 };
