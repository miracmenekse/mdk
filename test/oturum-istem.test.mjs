// Kapı: story 380 — oturum istemi ve kipi Epic aşamasına göre seçilir.
// Senaryo 1: story'siz ve taslaksız Analiz Epic → kip plan, istem bugünkü ilkIstem metni.
// Senaryo 2: taslağı gönderilmiş ama onaylanmamış Epic → kip plan, istem "onay bekliyor" ve "yeniden plan yazma" içerir.
// Senaryo 3: story'leri olan Geliştirme Epic → kip varsayilan, istem story no'larını içerir, planlayıcı istemi içermez.
// Senaryo 4: kayıtlı oturumla devam → spawn argümanları --resume <kimlik> ve istemi içerir, --permission-mode plan içermez.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gecici, KOK } from './yardim.mjs';
import { terminalYoneticisi } from '../uygulama/terminal.mjs';

// Henüz yazılmamış dışa aktarım tüm dosyayı çökertmesin: birleşik ad alanından oku.
const { oturumIstemi, ilkIstem } = await import('../uygulama/ekran/ekran.mjs');

const story = (no, bitti) => ({ no, baslik: `Story ${no}`, bitti, senaryolar: [], onayli: true });
const ayrinti = (no, ad, adimlar = [], durum = 'analiz') => ({ no, ad, durum, adimlar });

// Senaryo 1: Verilen story'siz ve taslaksız Analiz Epic'i, olunca oturumIstemi plan kipini ve bugünkü ilkIstem metnini verir
{
  assert.equal(typeof oturumIstemi, 'function', 'Senaryo 1: oturumIstemi dışa açık olmalı');
  const a = ayrinti('10', 'Epic 10 — Analiz', [], 'analiz');
  const sonuc = oturumIstemi('10', a, null);
  assert.equal(sonuc.kip, 'plan', 'Senaryo 1: analiz Epic plan kipinde açılır');
  assert.equal(sonuc.istem, ilkIstem('10', a.ad), 'Senaryo 1: istem bugünkü ilkIstem metnidir');
}

// Senaryo 2: Verilen taslağı gönderilmiş ama onaylanmamış Epic, olunca istem onay beklediğini söyler ve yeniden plan yazmayı yasaklar
{
  assert.equal(typeof oturumIstemi, 'function', 'Senaryo 2: oturumIstemi dışa açık olmalı');
  const a = ayrinti('11', 'Epic 11 — Taslak', [], 'analiz');
  const plan = { taslak: { yapi: { baglam: 'taslak metni' } }, onayli: null };
  const sonuc = oturumIstemi('11', a, plan);
  assert.equal(sonuc.kip, 'plan', 'Senaryo 2: taslak onayı beklerken plan kipi korunur');
  assert.match(sonuc.istem, /onay bekliyor/i, 'Senaryo 2: istem onay beklediğini içerir');
  assert.match(sonuc.istem, /yeniden plan yazma/i, 'Senaryo 2: istem yeniden plan yazmayı yasaklar');
}

// Senaryo 3: Verilen story'leri olan Geliştirme Epic'i, olunca varsayılan kipte story no'larını içerip planlayıcı istemini içermez
{
  assert.equal(typeof oturumIstemi, 'function', 'Senaryo 3: oturumIstemi dışa açık olmalı');
  const a = ayrinti('12', 'Epic 12 — Geliştirme', [story(3, false), story(4, true)], 'gelistirme');
  const plan = { taslak: { yapi: {} }, onayli: { yapi: {} } };
  const sonuc = oturumIstemi('12', a, plan);
  assert.equal(sonuc.kip, 'varsayilan', 'Senaryo 3: story olan Epic varsayılan kipte açılır');
  assert.match(sonuc.istem, /\b3\b/, 'Senaryo 3: istem story 3 numarasını içerir');
  assert.match(sonuc.istem, /\b4\b/, 'Senaryo 3: istem story 4 numarasını içerir');
  assert.ok(!sonuc.istem.includes('story taslağını sun'), 'Senaryo 3: planlayıcı istemi yer almaz');
}

// Senaryo 4: Verilen terminalYoneticisi sahte pty ile, kayıtlı oturumla devam ederken --resume <kimlik> ve istemi geçirir, plan izin modunu eklemez
{
  const kok = gecici('oturum-istem-');
  mkdirSync(join(kok, 'epic', '13'), { recursive: true });
  writeFileSync(join(kok, 'epic', '13', 'oturum.json'), JSON.stringify({ oturum: 'kimlik-13' }));
  const surecler = [];
  const pty = {
    spawn(dosya, args, secenek) {
      const s = { dosya, args, secenek };
      s.write = () => {};
      s.resize = () => {};
      s.kill = () => {};
      s.onData = () => ({ dispose() {} });
      s.onExit = () => ({ dispose() {} });
      surecler.push(s);
      return s;
    },
  };
  const y = terminalYoneticisi({ kok, pty, claude: '/sahte/claude', mdkKok: KOK, kimlikUret: () => 'yeni-kimlik' });
  const istem = 'Story 3 ve 4 yazılı; durumu özetle ve kullanıcıyı bekle.';
  y.ac({ epic: 13, istem, devam: true, kip: 'varsayilan' });
  assert.equal(surecler.length, 1, 'Senaryo 4: kayıtlı oturumla tek süreç başlar');
  const args = surecler[0].args;
  const ri = args.indexOf('--resume');
  assert.ok(ri >= 0, 'Senaryo 4: spawn argümanları --resume içerir');
  assert.equal(args[ri + 1], 'kimlik-13', 'Senaryo 4: kayıtlı kimlikle sürdürülür');
  assert.ok(args.includes(istem), 'Senaryo 4: istem spawn argümanlarında geçer');
  assert.ok(!args.includes('--permission-mode'), 'Senaryo 4: plan izin modu eklenmez');
}

console.log('oturum-istem ok');
process.exit(0);
