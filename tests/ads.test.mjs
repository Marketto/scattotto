// js/ads.js (skill pubblicita): codice AdSense standard a misura fissa, niente impressioni da bot o in locale.
import test from "node:test";
import assert from "node:assert/strict";
import { unit, size, allowed } from "../js/ads.js";
import { CONFIG } from "../js/config.js";

test("unità AdSense: etichetta, misura fissa standard, età solo se chiesta", () => {
  const u = unit({ client: "ca-pub-1234567890123456", slot: "111", width: 390 }, "Pubblicità");
  assert.match(u, /^<span class="ad-label" data-i18n="ads.label">Pubblicità<\/span><ins class="adsbygoogle" style="display:inline-block;width:320px;height:100px"/);
  assert.match(u, /data-ad-client="ca-pub-1234567890123456" data-ad-slot="111"/);
  assert.doesNotMatch(u, /age-treatment|data-ad-format/);
  assert.match(unit({ client: "c", slot: "1", age: 1 }, "x"), /data-tag-for-age-treatment="1"/);
  assert.deepEqual(size(1280), [728, 90]);
  assert.deepEqual(size(300), [320, 100]);
});

test("niente annunci per bot, in locale o senza rete", () => {
  const web = { hostname: "marketto.github.io", protocol: "https:" };
  assert.equal(allowed({ onLine: true, webdriver: false }, web), true);
  assert.equal(allowed({ onLine: true, webdriver: true }, web), false);
  assert.equal(allowed({ onLine: false, webdriver: false }, web), false);
  for (const hostname of ["localhost", "127.0.0.1", "[::1]", "192.168.1.5", "10.0.0.2", "172.20.1.1", "casa.local"]) assert.equal(allowed({ onLine: true }, { hostname, protocol: "https:" }), false);
  assert.equal(allowed({ onLine: true }, { hostname: "esempio.it", protocol: "http:" }), false);
});

test("configurazione della pubblicità ben formata (spenta o con ID editore e unità numeriche)", () => {
  const a = CONFIG.ads;
  if (!a) return;
  assert.match(a.client, /^ca-pub-\d{10,}$/);
  for (const [k, v] of Object.entries(a.slots || {})) assert.match(v, /^\d*$/, `slot ${k}`);
  assert.ok([0, 1, 2].includes(a.age ?? 0));
});
