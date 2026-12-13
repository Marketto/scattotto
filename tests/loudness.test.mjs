import test from "node:test";
import assert from "node:assert/strict";
import { lufs, peakDb } from "../tools/loudness.mjs";

const sine = (amp, f, rate, secs) => Float32Array.from({ length: Math.round(rate * secs) }, (_, i) => amp * Math.sin(2 * Math.PI * f * i / rate));

test("LUFS come BS.1770: seno a 1 kHz a −20 dBFS ≈ −23 LUFS", () => {
  const L = lufs([sine(0.1, 997, 48000, 5)], 48000);
  assert.ok(Math.abs(L - -23) < 0.2, `L=${L}`);
  assert.ok(Math.abs(peakDb([sine(0.1, 997, 48000, 1)]) - -20) < 0.05);
});

test("due canali uguali: +3 LU; silenzio: −Infinity", () => {
  const s = sine(0.1, 997, 48000, 3);
  assert.ok(Math.abs(lufs([s, s], 48000) - lufs([s], 48000) - 3.01) < 0.05);
  assert.equal(lufs([new Float32Array(48000)], 48000), -Infinity);
});

test("soglia relativa: un tratto molto più debole non abbassa il risultato", () => {
  const rate = 48000, loud = sine(0.1, 997, rate, 4), quiet = sine(0.001, 997, rate, 4);
  const both = new Float32Array(loud.length + quiet.length); both.set(loud); both.set(quiet, loud.length);
  assert.ok(Math.abs(lufs([both], rate) - lufs([loud], rate)) < 0.3); // senza la soglia relativa scenderebbe di ~3 LU
});

test("altre frequenze di campionamento: 44,1 kHz vicino ai 48 kHz", () => {
  assert.ok(Math.abs(lufs([sine(0.1, 997, 44100, 4)], 44100) - -23) < 0.4);
});

test("suoni brevi (sotto 0,4 s): misura su un blocco solo, mai -Infinity", () => {
  const L = lufs([sine(0.1, 997, 48000, 0.2)], 48000);
  assert.ok(Number.isFinite(L) && Math.abs(L - -23) < 0.5, `L=${L}`);
});
