// Story 282: Epic ekranında sadelik satırı — öngörü ve sonuç tek bakışta (saf HTML üreticileri + stil).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK } from './yardim.mjs';

const { sadelikSatiriHtml, epicSagHtml } = await import('../uygulama/ekran/epic.mjs');

const AYRINTI = { no: '8', ad: 'Yeni iş', durum: 'gelistirme', adimlar: [] };
const IS_ONGORU = `# iş

## Hazır çözüm
- Aranan: x

## Sadelik öngörüsü
Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~330 satır, +1 dosya, +0 bağımlılık
- Kullanıcıya yeni: ekran 0, düğme/karar 0, terim 2, durum 0
- Kod: dosya 6, satır ~330, yeni dosya 1, yeni bağımlılık 0
`;
const IS_RAPOR = `${IS_ONGORU}
## Sadelik raporu
Sadelik raporu: öngörü orta → gerçek kod düşük · dosya 6→4, satır ~330→210, yeni dosya 1→1, bağımlılık 0→0
- Kullanıcıya yeni (yalnız öngörü): ekran 0, düğme/karar 0, terim 2, durum 0
`;
const IS_YUKSEK = `# iş

## Sadelik öngörüsü
Sadelik öngörüsü: yüksek · kullanıcıya yeni 7 · kod ~900 satır, +3 dosya, +2 bağımlılık
- Kullanıcıya yeni: ekran 2, düğme/karar 3, terim 2, durum 0
- Kod: dosya 9, satır ~900, yeni dosya 3, yeni bağımlılık 2
- Sadeleştirme: Ayar ekranını çıkar, varsayılanı kullan.
`;
const rozet = (h) => (h.match(/<wa-badge[^>]*variant="([a-z]+)"/) || [])[1];

// Senaryo 1: iş dosyasında öngörü var → sağ bölmede aşamaların altında tek satır öngörü ve seviye rozeti
{
  const h = sadelikSatiriHtml(IS_ONGORU);
  assert.match(h, /^<p class="sadelik">/, 'Senaryo 1: satır p.sadelik');
  assert.ok(h.includes('Sadelik öngörüsü: orta · kullanıcıya yeni 2 · kod ~330 satır'), 'Senaryo 1: öngörü satırı görünür\n' + h);
  assert.equal(rozet(h), 'warning', 'Senaryo 1: orta seviye uyarı rozeti');
  assert.ok(!h.includes('- Kullanıcıya yeni'), 'Senaryo 1: ayrıntı satırları değil yalnız özet satırı');
  const sag = epicSagHtml(AYRINTI, false, null, null, '', IS_ONGORU);
  const iS = sag.indexOf('class="sadelik"');
  assert.ok(iS > sag.indexOf('class="asamalar"'), 'Senaryo 1: aşamaların altında');
  // Epic 76 (350): sadelik satırı belgenin "Çözüm" bölümünde
  const iC = sag.indexOf('data-bolum="cozum"');
  assert.ok(iC >= 0 && iS > iC, 'Senaryo 1: Çözüm bölümünün içinde');
  const kotu = sadelikSatiriHtml('## Sadelik öngörüsü\nSadelik öngörüsü: düşük · <img src=x onerror=alert(1)>\n');
  assert.ok(!kotu.includes('<img'), 'Senaryo 1: metin kaçırılır');
  assert.equal(rozet(kotu), 'success', 'Senaryo 1: düşük seviye başarı rozeti');
  const ekran = readFileSync(join(KOK, 'uygulama/ekran/ekran.mjs'), 'utf8');
  assert.match(ekran, /epicSagHtml\(ayrinti,[^\n]*isMetni[,)]/, 'Senaryo 1: Epic ekranı iş metnini sağ bölmeye geçirir');
}

// Senaryo 2: Epic bitti ve rapor yazıldı → aynı yerde "öngörü → gerçek" satırı (öngörü satırı yerine)
{
  const h = sadelikSatiriHtml(IS_RAPOR);
  assert.ok(h.includes('Sadelik raporu: öngörü orta → gerçek kod düşük'), 'Senaryo 2: rapor satırı görünür\n' + h);
  assert.ok(!h.includes('Sadelik öngörüsü: orta ·'), 'Senaryo 2: öngörü satırı yerine rapor');
  assert.equal(rozet(h), 'success', 'Senaryo 2: rozet gerçek seviyeye göre');
  const sag = epicSagHtml({ ...AYRINTI, durum: 'tamamlandi' }, false, null, null, '', IS_RAPOR);
  assert.equal((sag.match(/class="sadelik"/g) || []).length, 1, 'Senaryo 2: tek satır');
}

// Senaryo 3: seviye yüksek → rozet tehlike/uyarı renginde, yanında sadeleştirme önerisi tek cümle
{
  const h = sadelikSatiriHtml(IS_YUKSEK);
  assert.equal(rozet(h), 'danger', 'Senaryo 3: yüksek seviye kırmızı rozet');
  assert.ok(h.includes('Ayar ekranını çıkar, varsayılanı kullan.'), 'Senaryo 3: sadeleştirme önerisi görünür\n' + h);
  const rapor = sadelikSatiriHtml(`${IS_ONGORU}\n## Sadelik raporu\nSadelik raporu: öngörü orta → gerçek kod yüksek · dosya 6→12\n`);
  assert.equal(rozet(rapor), 'danger', 'Senaryo 3: raporda gerçek yüksekse kırmızı rozet');
}

// Senaryo 4: ne öngörü ne rapor → satır hiç çizilmez, boş kutu kalmaz
{
  for (const is of [null, '', '# iş\n\n## Hazır çözüm\n- Aranan: x\n']) {
    assert.equal(sadelikSatiriHtml(is), '', `Senaryo 4: boş (${JSON.stringify(is)})`);
    assert.ok(!epicSagHtml(AYRINTI, false, null, null, '', is).includes('sadelik'), 'Senaryo 4: sağ bölmede sadelik yok');
  }
  assert.ok(!epicSagHtml(AYRINTI).includes('sadelik'), 'Senaryo 4: iş parametresi verilmezse de yok (eski çağrılar)');
}

// Senaryo 5: açık ve koyu temada okunur → .sadelik kuralı yalnız tema jetonlarını kullanır (sabit renk yok)
{
  const css = readFileSync(join(KOK, 'uygulama/ekran/stil.css'), 'utf8');
  const kurallar = [...css.matchAll(/(^|\n)\s*\.sadelik[^{]*\{([^}]*)\}/g)].map((m) => m[2]);
  assert.ok(kurallar.length > 0, 'Senaryo 5: .sadelik kuralı var');
  for (const k of kurallar) {
    assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(k), 'Senaryo 5: sabit renk yok\n' + k);
    for (const d of k.matchAll(/(?:^|;)\s*((?:background-)?color|border(?:-[a-z]+)?)\s*:\s*([^;]+)/g)) {
      assert.match(d[2], /var\(--(metin|soluk|kenar|bolme|zemin|wa-[a-z0-9-]+)\)/, `Senaryo 5: ${d[1]} tema jetonu kullanır`);
    }
  }
}

console.log('uygulama-epic-sadelik: tamam');
