// Kapı: story 241 — Claude oturum satırları story/Epic zaman pencerelerine bağlanır (planlayıcı, alt ajan, kodcu hariç, bilinmeyen)
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gecici, join } from './yardim.mjs';
import { claudeKayitlari } from '../panel/claude.mjs';
import { bagla, storyPencereleri } from '../mdk-tuketim.mjs';

// Epic 9: ac 1000 → gelistir 2000 → adım 5 biter 3000 → adım 6 biter 4000
const COMMITLER = [
  { ts: 1000, konu: 'epic 9: ac' },
  { ts: 2000, konu: 'epic 9: gelistir' },
  { ts: 3000, konu: 'adım 5: Birinci iş (claude/haiku, rol kodcu)' },
  { ts: 4000, konu: 'adım 6: İkinci iş (orca/m1)' },
];
const P = storyPencereleri(COMMITLER, { 5: '9', 6: '9' });
const k = (ts, toplam, ek = {}) => ({ ts, model: 'claude-opus-5-5', oturum: 'ana-1', altajan: false, agentId: null, giris: 0, cikis: toplam, cacheOkuma: 0, cacheYazma: 0, toplam, ...ek });

// pencereler doğru çıkar
assert.deepEqual(P.storyler.map((s) => [s.story, s.epic, s.bas, s.bit]), [[5, '9', 2000, 3000], [6, '9', 3000, 4000]]);
assert.deepEqual(P.planlama.map((p) => [p.epic, p.bas, p.bit]), [['9', 1000, 2000]]);

// Senaryo 1: story penceresinde ana oturumda harcanan token → o story'ye "planlayıcı, yaklaşık"
{
  const b = bagla([k(2500, 100)], P);
  assert.equal(b.story[5].ana, 100);
  assert.equal(b.story[5].modeller['claude-opus-5-5'], 100);
  assert.equal(b.yaklasik, true);
}

// Senaryo 2: Epic'in geliştirmesi başlamadan harcanan token → Epic'in planlama satırı
{
  const b = bagla([k(1500, 50)], P);
  assert.equal(b.planlama[9].ana, 50);
  assert.equal(b.story[5]?.ana ?? 0, 0);
}

// Senaryo 3: kodcu claude oturumu kayıtta oturum kimliğiyle var → planlayıcıya ikinci kez sayılmaz
{
  const b = bagla([k(2500, 100), k(2600, 999, { oturum: 'kodcu-1' })], P, ['kodcu-1']);
  assert.equal(b.story[5].ana, 100);
  assert.equal(b.bilinmeyen.ana, 0);
}

// Senaryo 4: alt ajan (oturum içi kodcu) harcaması → ana oturumdan ayrı "alt ajan"
{
  const b = bagla([k(3500, 70, { altajan: true, agentId: 'a1' }), k(3600, 30)], P);
  assert.equal(b.story[6].altajan, 70);
  assert.equal(b.story[6].ana, 30);
  // okuyucu da alt ajan dosyasını ayrı işaretler; aynı message.id bir kez sayılır; ts milisaniye
  const kok = gecici('mdk-bagla-claude-'), proje = '/a/proje';
  mkdirSync(join(kok, '-a-proje', 's1', 'subagents'), { recursive: true });
  const satir = (id, cikis, ek = {}) => JSON.stringify({ type: 'assistant', timestamp: '2026-12-04T10:00:00.000Z', sessionId: 's1', cwd: proje, message: { id, model: 'claude-haiku-5-5', usage: { input_tokens: 1, output_tokens: cikis, cache_read_input_tokens: 10, cache_creation_input_tokens: 100 } }, ...ek });
  writeFileSync(join(kok, '-a-proje', 's1.jsonl'), [satir('m1', 5), satir('m1', 9), satir('m2', 2)].join('\n') + '\n');
  writeFileSync(join(kok, '-a-proje', 's1', 'subagents', 'agent-x.jsonl'), satir('m3', 4, { isSidechain: true, agentId: 'x' }) + '\n');
  mkdirSync(join(kok, '-b-baska'));
  writeFileSync(join(kok, '-b-baska', 's2.jsonl'), JSON.stringify({ type: 'assistant', timestamp: '2026-12-04T11:00:00.000Z', sessionId: 's2', cwd: '/b/baska', message: { id: 'm9', model: 'claude-haiku-5-5', usage: { input_tokens: 0, output_tokens: 1, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }) + '\n');
  const r = claudeKayitlari(proje, kok);
  assert.equal(r.length, 3, 'm1 tekilleşir, m2 ve alt ajan m3');
  const m1 = r.find((x) => x.cikis === 9);
  assert.ok(m1, 'tekrarlı message.id için çıkışı en büyük satır');
  assert.equal(m1.toplam, 1 + 9 + 10 + 100);
  assert.equal(m1.oturum, 's1');
  assert.equal(m1.ts, Date.parse('2026-12-04T10:00:00.000Z'));
  const alt = r.find((x) => x.altajan);
  assert.equal(alt.agentId, 'x');
  assert.equal(r.filter((x) => x.altajan).length, 1);
  assert.equal(claudeKayitlari(null, kok).length, 4, 'proje null → tüm projeler');
}

// Senaryo 5: hiçbir pencereye düşmeyen token → "bilinmeyen"
{
  const b = bagla([k(500, 11), k(9000, 30, { altajan: true })], P);
  assert.equal(b.bilinmeyen.ana, 11);
  assert.equal(b.bilinmeyen.altajan, 30);
}
console.log('maliyet-bagla.test ok');
