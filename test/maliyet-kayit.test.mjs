// Kapı: story 239 — kodcu claude koşusunun kaydına token, oturum, süre ve API eşdeğeri maliyet; eski kayıt biçimi korunur
import assert from 'node:assert/strict';
import { KOK, commit, depo, gecici, join, kos, metrikler, oku, writeFileSync } from './yardim.mjs';

const KAPI = `node -e "process.exit(require('fs').existsSync('cikti.txt')?0:1)"`;
const PLAN = ['Kurallar (tüm adımlar için):', '- Kapı dosyalarına dokunma.', '', '## Epic 1 — A', '- [ ] 1. İş', '  - Kapı: `' + KAPI + '`', ''].join('\n');
const YUR = { varsayilan: 'cc', liste: [{ ad: 'cc', baslik: 'Test claude', planlayici: ['claude', '-p', '{istem}'], roller: { kodcu: 'claude/ucuz' } }] };
const SONUC = { type: 'result', subtype: 'success', session_id: 'ses-kodcu-1', total_cost_usd: 0.0123, usage: { input_tokens: 10, output_tokens: 20, cache_creation_input_tokens: 30, cache_read_input_tokens: 40 } };

// sahte claude: argv'yi yazar, cikti.txt üretir, CIKTI'ya göre stream-json / düz metin / bozuk sonuç basar
function kur(cikti) {
  const T = gecici('mdk-maliyet-kayit-'), R = join(T, 'proje');
  writeFileSync(join(T, 'yur.json'), JSON.stringify(YUR));
  writeFileSync(join(T, 'claude.mjs'), `import fs from 'node:fs';
fs.writeFileSync(process.env.STUB_DIR + '/argv', JSON.stringify(process.argv.slice(2)));
fs.writeFileSync('cikti.txt', 'tamam');
${cikti}
`);
  depo({ 'PLAN.md': PLAN }, { R });
  commit(R, 'ilk');
  const s = kos(join(KOK, 'mdk-rol.mjs'), ['kodcu', '1'], { cwd: R, env: { STUB_DIR: T, MDK_CLAUDE: join(T, 'claude.mjs'), MDK_YURUTUCULER: join(T, 'yur.json'), ILK: '30', SURE: '60' } });
  const k = metrikler(join(R, 'metrikler.jsonl')).at(-1) ?? {};
  return { s, k, argv: JSON.parse(oku(join(T, 'argv')) || '[]') };
}

// Senaryo 1: kodcu claude ile story koşar → kayıtta token, oturum kimliği, süre ve API eşdeğeri maliyet
{
  const satirlar = [{ type: 'system', subtype: 'init', session_id: 'ses-kodcu-1' }, { type: 'assistant', message: { content: [] } }, SONUC];
  const { s, k, argv } = kur(`for (const o of ${JSON.stringify(satirlar)}) console.log(JSON.stringify(o));`);
  assert.equal(s.kod, 0, s.cikti);
  assert.equal(argv[argv.indexOf('--output-format') + 1], 'stream-json', 'claude stream-json ile koşar: ' + JSON.stringify(argv).slice(0, 200));
  assert.ok(argv.includes('--verbose'), 'stream-json için --verbose');
  assert.equal(k.gecti, true, JSON.stringify(k));
  assert.equal(k.token, 100, 'token = 4 usage alanının toplamı');
  assert.equal(k.oturum, 'ses-kodcu-1');
  assert.equal(k.api_esdeger, 0.0123);
  assert.equal(typeof k.sure_sn, 'number', 'süre yazılır');
  assert.equal(typeof k.baslangic, 'number', 'başlangıç zamanı yazılır');
  assert.ok(k.baslangic <= k.ts, 'başlangıç kayıttan önce');
}

// Senaryo 2: claude çıktısında sonuç satırı yok ya da bozuk → token boş, koşu bozulmaz
for (const cikti of ["console.log('bitti, düz metin');", "console.log('{\"type\":\"result\",\"usage\":');"]) {
  const { s, k } = kur(cikti);
  assert.equal(s.kod, 0, s.cikti);
  assert.equal(k.gecti, true, JSON.stringify(k));
  assert.equal(k.token, null, 'token boş');
  assert.ok(!('oturum' in k), 'oturum yazılmaz');
}

// Senaryo 3: yeni seçenekler verilmeden eski biçimde kayıt → eskisiyle aynı alanlar; verilince yeni alanlar
{
  const D = gecici('mdk-maliyet-kayit-eski-');
  const s = kos(join(KOK, 'mdk-kayit.mjs'), ['7', '--yurutucu', 'cc', '--model', 'claude/ucuz', '--gecti', 'true', '--dizin', D]);
  assert.equal(s.kod, 0, s.cikti);
  const k = metrikler(join(D, 'metrikler.jsonl')).at(-1);
  assert.deepEqual(Object.keys(k).sort(), ['adim', 'deneme', 'gecti', 'maliyet', 'model', 'neden', 'sure_sn', 'token', 'ts', 'yurutucu'].sort());
  assert.equal(k.maliyet, 0);
  const y = kos(join(KOK, 'mdk-kayit.mjs'), ['8', '--yurutucu', 'cc', '--model', 'claude/ucuz', '--gecti', 'false', '--maliyet', '0.5', '--api-esdeger', '0.02', '--oturum', 'ses-9', '--baslangic', '1796000000000', '--dizin', D]);
  assert.equal(y.kod, 0, y.cikti);
  const k2 = metrikler(join(D, 'metrikler.jsonl')).at(-1);
  assert.equal(k2.maliyet, 0.5);
  assert.equal(k2.api_esdeger, 0.02);
  assert.equal(k2.oturum, 'ses-9');
  assert.equal(k2.baslangic, 1796000000000);
}
console.log('maliyet-kayit.test ok');
