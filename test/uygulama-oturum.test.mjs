// Kapı: story 251 — oturum yöneticisi (uygulama/oturum.mjs). Gerçek Claude çağrılmaz: sahte `sorgu` verilir.
// Kullanım: node test/uygulama-oturum.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { oturumAc } from '../uygulama/oturum.mjs';

const kok = mkdtempSync(join(tmpdir(), 'oturum-'));
mkdirSync(join(kok, 'epic', '7'), { recursive: true });

// Sahte query: seçenekleri kaydeder, kullanıcı iletilerini toplar, canUseTool'u üç araç için çağırır.
function sahteYap(kimlik) {
  const kayit = { secenekler: null, iletiler: [], kararlar: {}, mod: null, durdu: false };
  const sorgu = ({ prompt, options }) => {
    kayit.secenekler = options;
    const girdi = prompt[Symbol.asyncIterator]();
    async function* akis() {
      const ilk = await girdi.next();
      kayit.iletiler.push(ilk.value);
      yield { type: 'system', subtype: 'init', session_id: kimlik };
      yield { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'Mer' } } };
      yield { type: 'stream_event', event: { type: 'content_block_delta', delta: { type: 'text_delta', text: 'haba' } } };
      yield { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Read', input: { file_path: 'epic/7/is.md' } }] } };
      const sinyal = { signal: new AbortController().signal };
      kayit.kararlar.soru = await options.canUseTool('AskUserQuestion', { questions: [{ question: 'Hangi ekran?', options: [{ label: 'Pano', description: 'a' }, { label: 'Epic', description: 'b' }] }] }, sinyal);
      kayit.kararlar.bash = await options.canUseTool('Bash', { command: 'rm -rf x' }, sinyal);
      kayit.kararlar.plan = await options.canUseTool('ExitPlanMode', { plan: '# Plan\n1. adım' }, sinyal);
      const ikinci = await girdi.next();
      if (!ikinci.done) kayit.iletiler.push(ikinci.value);
      yield { type: 'result', subtype: 'success', total_cost_usd: 0.12, session_id: kimlik };
    }
    const it = akis();
    it.setPermissionMode = async (m) => { kayit.mod = m; };
    it.interrupt = async () => { kayit.durdu = true; };
    return it;
  };
  return { sorgu, kayit };
}

const bekle = (kosul, ms = 3000) => new Promise((coz, red) => {
  const bas = Date.now();
  const t = setInterval(() => {
    if (kosul()) { clearInterval(t); coz(); } else if (Date.now() - bas > ms) { clearInterval(t); red(new Error('zaman aşımı')); }
  }, 10);
});

// 1. açılış: plan modu, cwd, akışlı istem, olaylar ve kararlar
{
  const { sorgu, kayit } = sahteYap('oturum-abc');
  const olaylar = [];
  let o;
  o = oturumAc({
    kok, epic: 7, istem: 'Epic 7 için planla', sorgu,
    olay: (x) => {
      olaylar.push(x);
      if (x.tur === 'soru') o.soruYanit(x.id, { 'Hangi ekran?': 'Epic' });
      if (x.tur === 'izin') o.izinYanit(x.id, false, 'silme yok');
      if (x.tur === 'plan') { o.planYanit(x.id, false, 'adım 2 eksik'); o.gonder('ikinci ileti'); }
    },
  });
  await bekle(() => olaylar.some((x) => x.tur === 'bitti'));

  assert.equal(kayit.secenekler.cwd, kok, 'cwd proje kökü');
  assert.equal(kayit.secenekler.permissionMode, 'plan', 'varsayılan plan modu');
  assert.equal(kayit.secenekler.includePartialMessages, true);
  assert.equal(kayit.secenekler.resume, undefined, 'ilk açılışta resume yok');
  assert.equal(kayit.iletiler[0].type, 'user');
  assert.equal(kayit.iletiler[0].message.content, 'Epic 7 için planla', 'ilk istem akışın ilk öğesi');
  assert.equal(kayit.iletiler[1]?.message?.content, 'ikinci ileti', 'gonder kuyruğa ekler');

  // Senaryo 1: plan modunda proje klasöründe başlar, yanıt parça parça gelir
  const metin = olaylar.filter((x) => x.tur === 'metin').map((x) => x.parca).join('');
  assert.equal(metin, 'Merhaba', 'metin parça parça');
  const arac = olaylar.find((x) => x.tur === 'arac');
  assert.equal(arac?.ad, 'Read');
  assert.match(arac.ozet, /epic\/7\/is\.md/);
  assert.ok(olaylar.some((x) => x.tur === 'basladi' && x.oturum === 'oturum-abc'));

  // Senaryo 2: soru seçenekleriyle gelir, cevap Claude'a iletilir
  const soru = olaylar.find((x) => x.tur === 'soru');
  assert.equal(soru.sorular[0].question, 'Hangi ekran?');
  assert.equal(soru.sorular[0].options[1].label, 'Epic');
  assert.equal(kayit.kararlar.soru.behavior, 'allow');
  assert.deepEqual(kayit.kararlar.soru.updatedInput.answers, { 'Hangi ekran?': 'Epic' });
  assert.equal(kayit.kararlar.soru.updatedInput.questions[0].question, 'Hangi ekran?', 'sorular korunur');

  // Senaryo 3: izin olayı; reddet notla geri çevirir (izin ver: aşağıda devam bölümünde)
  const izin = olaylar.find((x) => x.tur === 'izin');
  assert.equal(izin.ad, 'Bash');
  assert.match(izin.ozet, /rm -rf x/);
  assert.equal(kayit.kararlar.bash.behavior, 'deny');
  assert.equal(kayit.kararlar.bash.message, 'silme yok');

  // Senaryo 4: plan olayı; yorum geri çevirir (onay: aşağıda devam bölümünde)
  const plan = olaylar.find((x) => x.tur === 'plan');
  assert.match(plan.plan, /1\. adım/);
  assert.equal(kayit.kararlar.plan.behavior, 'deny');
  assert.equal(kayit.kararlar.plan.message, 'adım 2 eksik');

  const bitti = olaylar.find((x) => x.tur === 'bitti');
  assert.equal(bitti.maliyet, 0.12);
  assert.equal(bitti.oturum, 'oturum-abc');

  const dosya = join(kok, 'epic', '7', 'oturum.json');
  assert.ok(existsSync(dosya), 'oturum kimliği kaydedilir');
  assert.equal(JSON.parse(readFileSync(dosya, 'utf8')).oturum, 'oturum-abc');

  await o.modDegistir('acceptEdits');
  assert.equal(kayit.mod, 'acceptEdits');
  await o.durdur();
  assert.equal(kayit.durdu, true);
}

// Senaryo 5: devam kaydedilen oturum kimliğiyle sürer
// 2. devam: kaydedilen kimlikle resume; izin ve plan onayı allow döner
{
  const { sorgu, kayit } = sahteYap('oturum-abc');
  const olaylar = [];
  let o;
  o = oturumAc({
    kok, epic: 7, istem: 'devam', devam: true, sorgu,
    olay: (x) => {
      olaylar.push(x);
      if (x.tur === 'soru') o.soruYanit(x.id, { 'Hangi ekran?': 'Pano' });
      if (x.tur === 'izin') o.izinYanit(x.id, true);
      if (x.tur === 'plan') { o.planYanit(x.id, true); o.durdur(); }
    },
  });
  await bekle(() => kayit.kararlar.plan);
  assert.equal(kayit.secenekler.resume, 'oturum-abc', 'devam kaydedilen kimliği kullanır');
  assert.equal(kayit.kararlar.bash.behavior, 'allow');
  assert.deepEqual(kayit.kararlar.bash.updatedInput, { command: 'rm -rf x' });
  assert.equal(kayit.kararlar.plan.behavior, 'allow');
  // Plan onayından sonra oturum terminaldeki gibi Auto moda geçer ve ekrana bildirilir
  assert.deepEqual(kayit.kararlar.plan.updatedPermissions, [{ type: 'setMode', mode: 'auto', destination: 'session' }]);
  assert.ok(olaylar.some((x) => x.tur === 'mod' && x.mod === 'auto'), 'mod olayı');
}

// 3. hata: sorgu atarsa hata olayı
{
  const olaylar = [];
  oturumAc({ kok, epic: 8, istem: 'x', sorgu: () => { throw new Error('claude bulunamadı'); }, olay: (x) => olaylar.push(x) });
  await bekle(() => olaylar.some((x) => x.tur === 'hata'));
  assert.match(olaylar.find((x) => x.tur === 'hata').ileti, /claude bulunamadı/);
}

console.log('uygulama-oturum ok');
process.exit(0);
