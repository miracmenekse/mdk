// Kapı: story 268 — Epic ekranında kararlar: tartışma, etki krokisi, Figma ve onay/ret.
// Saf HTML vakaları (epicKararHtml) + gerçek Electron penceresinde geçici proje klasörüyle uçtan uca doğrulama.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KOK, depo, commit, uyu } from './yardim.mjs';

const epicModul = await import('../uygulama/ekran/epic.mjs');
const { epicKararHtml } = epicModul;

const cozHtml = (s) => String(s ?? '')
  .replace(/&quot;/g, '"')
  .replace(/&#39;/g, "'")
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&amp;/g, '&');
const duz = (h) => cozHtml(String(h ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const kucukTr = (s) => String(s ?? '').toLocaleLowerCase('tr');

const TARTISMA = {
  epic: '21',
  durum: 'bitti',
  neden: 'Kapsamı netleştirmek',
  personalar: [{ ad: 'Ürün Yöneticisi' }, { ad: 'Mühendis' }],
  turlar: [
    {
      tur: 1,
      ad: 'Değerlendirme',
      mesajlar: [
        { persona: 'Ürün Yöneticisi', model: 'm', metin: 'Karar yükü azalır.' },
        { persona: 'Mühendis', model: 'm', metin: 'Tek modülde çözülür.' },
      ],
    },
  ],
  cozum: {
    model: 'm',
    metin: [
      '## Çözüm',
      'Sağ bölmede özet karar kutusu gösterilir.',
      '',
      '## Tahmini story listesi',
      '- Karar bileşeni yazılması',
      '- Kroki önizleme bağlanması',
    ].join('\n'),
  },
};

const EPIK_ANALIZ = {
  no: '21',
  ad: 'Epic 21 — Karar Deneme',
  durum: 'analiz',
  statu: 'analiz',
  onay: false,
  etki: null,
  figma: null,
  karar: null,
  alindi: false,
};

// Senaryo 1: tartışılmış Epic için epicKararHtml tartışma özetini ve tahmini story listesini üretir; sınır ve kaçış korunur
{
  assert.equal(typeof epicKararHtml, 'function', 'epicKararHtml dışa aktarılır');
  const kaynak = readFileSync(join(KOK, 'uygulama', 'ekran', 'epic.mjs'), 'utf8');
  assert.ok(!/from\s+['"][^'"]*panel\//.test(kaynak), 'epic.mjs panel/ altından içe aktarmaz');

  const h = epicKararHtml(EPIK_ANALIZ, TARTISMA);
  assert.equal(typeof h, 'string', 'epicKararHtml HTML metni döndürür');
  const metin = duz(h);
  assert.ok(metin.includes('Sağ bölmede özet karar kutusu gösterilir.'), 'tartışma/çözüm özeti görünür: ' + metin);
  assert.ok(metin.includes('Karar bileşeni yazılması'), 'ilk tahmini story görünür');
  assert.ok(metin.includes('Kroki önizleme bağlanması'), 'ikinci tahmini story görünür');

  assert.equal(typeof epicKararHtml(EPIK_ANALIZ, null), 'string', 'tartışma yokken çökmez');
  assert.equal(typeof epicKararHtml(null, null), 'string', 'boş girdide çökmez');

  const xssTartisma = {
    ...TARTISMA,
    turlar: [{ tur: 1, ad: 'Tur', mesajlar: [{ persona: 'A', model: 'm', metin: '<script>alert(1)</script>' }] }],
    cozum: { metin: '## Çözüm\nÖzet <img src=x onerror=alert(1)>\n## Tahmini story listesi\n- İş <b>1</b>' },
  };
  const hXss = epicKararHtml({ ...EPIK_ANALIZ, ad: 'Epic <script>' }, xssTartisma);
  assert.ok(!hXss.includes('<script>'), 'script etiketi kaçışlanır');
  assert.ok(!hXss.includes('<img src=x'), 'img etiketi kaçışlanır');
  assert.ok(!hXss.includes('<b>1</b>'), 'story satırındaki HTML kaçışlanır');
}

// Senaryo 2: Epic'te - Etki: varsa button[data-etki] ("Etki krokisi") görünür, yoksa görünmez
{
  const hVar = epicKararHtml({ ...EPIK_ANALIZ, etki: 'etki/kroki-21.html' }, TARTISMA);
  assert.match(hVar, /<(?:wa-)?button\b[^>]*\bdata-etki=["']etki\/kroki-21\.html["']/i, 'button[data-etki] etki yolunu taşır');
  assert.ok(kucukTr(duz(hVar)).includes('etki krokisi'), '"Etki krokisi" düğme metni görünür');

  const hYok = epicKararHtml({ ...EPIK_ANALIZ, etki: null }, TARTISMA);
  assert.doesNotMatch(hYok, /\bdata-etki=/i, 'etki yokken data-etki düğmesi gösterilmez');

  const hKacis = epicKararHtml({ ...EPIK_ANALIZ, etki: 'etki/a"b.html' }, TARTISMA);
  assert.ok(!hKacis.includes('data-etki="etki/a"b.html"'), 'data-etki niteliği kaçışlanır');
}

// Senaryo 3: Epic'te - Figma: varsa "Figma'da aç" bağlantısı görünür, yoksa görünmez
{
  const url = 'https://www.figma.com/design/abc123/Proje?node-id=1-2';
  const hVar = epicKararHtml({ ...EPIK_ANALIZ, figma: url }, TARTISMA);
  assert.match(hVar, /<a\b[^>]*\bhref=["']https:\/\/www\.figma\.com\/design\/abc123\/Proje\?node-id=1-2["']/i, 'Figma bağlantısı üretilir');
  assert.ok(duz(hVar).includes("Figma'da aç"), '"Figma\'da aç" metni görünür');

  const hTirnak = epicKararHtml({ ...EPIK_ANALIZ, figma: 'https://www.figma.com/design/a?x="1"' }, TARTISMA);
  assert.ok(hTirnak.includes('&quot;1&quot;'), 'Figma adresindeki tırnak kaçışlanır');

  const hYok = epicKararHtml({ ...EPIK_ANALIZ, figma: null }, TARTISMA);
  assert.ok(!duz(hYok).includes("Figma'da aç"), 'Figma yokken "Figma\'da aç" görünmez');
}

// Senaryo 4: durum analiz/tasarım (onay bekliyor) ise onay, figma ve notlu ret kontrolleri görünür; geliştirmede/tamamlandıda görünmez
{
  for (const asama of ['analiz', 'tasarim']) {
    const h = epicKararHtml({ ...EPIK_ANALIZ, durum: asama, statu: asama, onay: false }, TARTISMA);
    assert.match(h, /<(?:wa-)?button\b[^>]*\bdata-epic-karar=["']onay["']/i, `${asama}: data-epic-karar="onay" düğmesi var`);
    assert.match(h, /<(?:wa-)?button\b[^>]*\bdata-epic-karar=["']figma["']/i, `${asama}: data-epic-karar="figma" düğmesi var`);
    const metin = duz(h);
    assert.ok(/onayla/i.test(metin), `${asama}: "Onayla" metni görünür`);
    assert.ok(metin.includes("Figma'da çiz"), `${asama}: "Figma'da çiz" metni görünür`);
    assert.ok(/reddet/i.test(metin), `${asama}: "Reddet" düğmesi görünür`);
    assert.match(h, /<(?:wa-)?(?:textarea|input)\b/i, `${asama}: notlu ret için metin alanı var`);
  }

  for (const bitmisAsama of ['gelistirme', 'tamamlandi']) {
    const h = epicKararHtml({ ...EPIK_ANALIZ, durum: bitmisAsama, statu: bitmisAsama }, TARTISMA);
    assert.doesNotMatch(h, /\bdata-epic-karar=["']onay["']/i, `${bitmisAsama}: onay düğmesi gösterilmez`);
    assert.doesNotMatch(h, /\bdata-epic-karar=["']figma["']/i, `${bitmisAsama}: figma çiz düğmesi gösterilmez`);
  }
}

// ---------------------------------------------------------------------------
// Gerçek Electron penceresi: geçici proje klasöründe tartışma, kroki, Figma ve /api/karar
// ---------------------------------------------------------------------------
const ELECTRON = join(KOK, 'uygulama', 'node_modules', 'electron', 'dist', 'Electron.app', 'Contents', 'MacOS', 'Electron');
if (process.platform !== 'darwin' || !existsSync(ELECTRON)) {
  console.log('uygulama-epic-karar gerçek pencere bölümü atlandı (Electron ikilisi yok ya da macOS değil)');
} else {
  const PLAN = [
    'Görev kod: m/a',
    '',
    '## Epic 20 — Geliştirmedeki Epic',
    '- Durum: gelistirme',
    '',
    '- [ ] 1. Mevcut story',
    '  - Kabul: Verilen x, olunca y, beklenen z',
    '  - Kapı: `node -e 0`',
    '',
    '## Epic 21 — Tartışma ve Kroki',
    '- Durum: analiz',
    '- Tartışma: epic/21',
    '- Etki: etki/kroki-21.html',
    '',
    '## Epic 22 — Tasarım ve Figma',
    '- Durum: tasarim',
    '- Tartışma: epic/22',
    '- Figma: https://www.figma.com/design/abc123/Proje?node-id=1-2',
    '',
    '## Epic 23 — Ret Denemesi',
    '- Durum: analiz',
    '- Tartışma: epic/23',
    '',
  ].join('\n');

  const KROKI_HTML = [
    '<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Kroki</title></head><body>',
    '<figure><figcaption>Önce</figcaption><svg id="once" viewBox="0 0 100 50"><rect width="100" height="50"/></svg></figure>',
    '<figure><figcaption>Sonra</figcaption><svg id="sonra" viewBox="0 0 100 50"><rect class="degisen" width="100" height="50"/></svg></figure>',
    '</body></html>',
  ].join('\n');

  const R = depo({
    'PLAN.md': PLAN,
    'etki/kroki-21.html': KROKI_HTML,
    'epic/21/is.md': '# Tartışma ve Kroki\n',
    'epic/21/tartisma.json': JSON.stringify(TARTISMA, null, 2) + '\n',
    'epic/22/is.md': '# Tasarım ve Figma\n',
    'epic/22/tartisma.json': JSON.stringify({ ...TARTISMA, epic: '22' }, null, 2) + '\n',
    'epic/23/is.md': '# Ret Denemesi\n',
    'epic/23/tartisma.json': JSON.stringify({ ...TARTISMA, epic: '23' }, null, 2) + '\n',
  });
  commit(R, 'ilk');

  const kararKayitlari = () => {
    const yol = join(R, 'etki', 'kararlar.jsonl');
    if (!existsSync(yol)) return [];
    return readFileSync(yol, 'utf8').split('\n').filter(Boolean).map((s) => JSON.parse(s));
  };

  const kararBekle = async (kosul, ad) => {
    for (let i = 0; i < 80; i++) {
      const l = kararKayitlari();
      if (kosul(l)) return l;
      await uyu(100);
    }
    throw new Error('kararlar.jsonl beklenen kaydı almadı: ' + ad + ' · mevcut: ' + JSON.stringify(kararKayitlari()));
  };

  const PORT = 9400 + Math.floor(Math.random() * 400);
  const SAHTE_CLAUDE = join(R, '.sahte-claude');
  writeFileSync(SAHTE_CLAUDE, '#!/usr/bin/env node\nprocess.stdout.write("SAHTE\\r\\n"); process.stdin.resume();\n');
  chmodSync(SAHTE_CLAUDE, 0o755);
  mkdirSync(join(R, '.claude-projeler'), { recursive: true });

  const c = spawn(ELECTRON, ['.', `--remote-debugging-port=${PORT}`, `--user-data-dir=${join(R, '.electron-veri')}`], {
    cwd: join(KOK, 'uygulama'),
    env: { ...process.env, MDK_PROJE: R, MDK_CLAUDE: SAHTE_CLAUDE, CLAUDE_PROJECTS: join(R, '.claude-projeler') },
    stdio: 'ignore',
  });

  const sayfaBul = async () => {
    for (let i = 0; i < 80; i++) {
      try {
        const s = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find((x) => x.type === 'page');
        if (s) return s;
      } catch {}
      await uyu(250);
    }
    throw new Error('pencere açılmadı');
  };

  try {
    const ws = new WebSocket((await sayfaBul()).webSocketDebuggerUrl);
    let id = 0;
    const bek = new Map();
    const istisnalar = [];
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); }
      if (m.method === 'Runtime.exceptionThrown') {
        istisnalar.push(m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text);
      }
    };
    await new Promise((coz) => (ws.onopen = coz));
    const gonder = (method, params = {}) => new Promise((coz) => {
      const i = ++id;
      bek.set(i, coz);
      ws.send(JSON.stringify({ id: i, method, params }));
      setTimeout(() => { if (bek.delete(i)) coz({}); }, 5000);
    });
    ws.onclose = () => { for (const [, coz] of bek) coz({}); bek.clear(); };
    await gonder('Runtime.enable');

    const degerlendir = async (ifade) => (await gonder('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true })).result?.result?.value;
    const bekle = async (ifade, ad) => {
      for (let i = 0; i < 120; i++) {
        if (await degerlendir(ifade)) return;
        await uyu(100);
      }
      const ekran = await degerlendir('document.body?.innerText || ""');
      throw new Error(`beklenen olmadı: ${ad} · ekran: ${JSON.stringify(String(ekran).slice(0, 700))} · istisnalar: ${JSON.stringify(istisnalar)}`);
    };

    // Senaryo 1: tartışılmış Epic açılır → sağ bölmede tartışma özeti ve tahmini story listesi görünür
    await bekle(`!!document.querySelector('#sol [data-epic="21"]')`, 'Epic 21 satırı');
    await degerlendir(`document.querySelector('#sol [data-epic="21"]').click()`);
    await bekle(
      `(() => {
        const s = document.getElementById('sag')?.innerText || '';
        return s.includes('Sağ bölmede özet karar kutusu gösterilir.')
          && s.includes('Karar bileşeni yazılması')
          && s.includes('Kroki önizleme bağlanması');
      })()`,
      'sağ bölmede tartışma özeti ve tahmini story listesi',
    );
    await bekle(`!!document.querySelector('#orta #terminal-kap .xterm')`, 'ilk açılışta terminal bağlı');

    // Senaryo 2: "Etki krokisi"ne basılır → kroki orta bölmede önce/sonra iframe ile açılır; geri dönüşte terminal yeniden bağlanır
    await bekle(`!!document.querySelector('#sag [data-etki]')`, 'Etki krokisi düğmesi');
    await degerlendir(`document.querySelector('#sag [data-etki]').click()`);
    await bekle(
      `(() => {
        const orta = document.getElementById('orta');
        if (!orta) return false;
        const cerceveler = [...orta.querySelectorAll('iframe')];
        if (!cerceveler.length) return false;
        const srcler = cerceveler.map((f) => decodeURIComponent(f.getAttribute('src') || ''));
        const dosyaVar = srcler.every((s) => s.includes('/dosya?yol=') && s.includes('etki/kroki-21.html'));
        const ikili = srcler.some((s) => s.includes('once')) && srcler.some((s) => s.includes('sonra'));
        const metin = (orta.innerText || '').toLocaleLowerCase('tr');
        const etiketli = (metin.includes('önce') || metin.includes('once')) && metin.includes('sonra');
        return dosyaVar && (ikili || etiketli);
      })()`,
      'orta bölmede önce/sonra etki krokisi iframe',
    );

    // Geri dönüş: orta bölmede geri/kapat düğmesi varsa ona basılır, hâlâ kroki açıksa Epic yeniden seçilir → terminal yeniden bağlanır
    await degerlendir(`(() => {
      const geri = document.querySelector('#orta button, #orta wa-button');
      if (geri) geri.click();
    })()`);
    await uyu(150);
    if (!(await degerlendir(`!!document.querySelector('#orta #terminal-kap')`))) {
      await degerlendir(`document.querySelector('#sol [data-epic="21"]').click()`);
    }
    await bekle(`!!document.querySelector('#orta #terminal-kap .xterm')`, 'geri dönüşte terminal yeniden bağlanır');

    // Senaryo 4: onay bekleyen Epic'te "Onayla"ya basılır → /api/karar'a gider ve ekranda "karar gönderildi" görünür
    await bekle(`!!document.querySelector('#sag [data-epic-karar="onay"]')`, 'Onayla düğmesi');
    await degerlendir(`(() => {
      window.__kararGoruldu = false;
      const denetle = () => {
        if ((document.body?.innerText || '').toLocaleLowerCase('tr').includes('karar gönderildi')) window.__kararGoruldu = true;
      };
      new MutationObserver(denetle).observe(document.body, { childList: true, subtree: true, characterData: true });
      document.querySelector('#sag [data-epic-karar="onay"]').click();
      denetle();
    })()`);
    const onayKayit = await kararBekle((l) => l.some((k) => k.epic === '21' && k.tur === 'onay'), 'Epic 21 onay');
    assert.ok(onayKayit.some((k) => k.epic === '21' && k.tur === 'onay' && k.metin === ''), 'kararlar.jsonl içinde epic 21 onay kaydı');
    await bekle(
      `window.__kararGoruldu || (document.body?.innerText || '').toLocaleLowerCase('tr').includes('karar gönderildi')`,
      'onay sonrası "karar gönderildi" görünür',
    );

    // Senaryo 3: Figma bağlantısı olan Epic açılır → "Figma'da aç" bağlantısı görünür
    await degerlendir(`document.querySelector('#sol [data-epic="22"]').click()`);
    await bekle(
      `(() => {
        const a = [...document.querySelectorAll('#sag a')].find((el) => (el.getAttribute('href') || '').includes('figma.com/design/abc123/Proje'));
        return !!a && (a.textContent || '').includes("Figma'da aç");
      })()`,
      '"Figma\'da aç" bağlantısı',
    );

    // Senaryo 4: "Figma'da çiz"e basılır → /api/karar'a figma kararı gider ve "karar gönderildi" görünür
    await bekle(`!!document.querySelector('#sag [data-epic-karar="figma"]')`, "Figma'da çiz düğmesi");
    await degerlendir(`(() => {
      window.__kararGoruldu = false;
      document.querySelector('#sag [data-epic-karar="figma"]').click();
      if ((document.body?.innerText || '').toLocaleLowerCase('tr').includes('karar gönderildi')) window.__kararGoruldu = true;
    })()`);
    await kararBekle((l) => l.some((k) => k.epic === '22' && k.tur === 'figma'), 'Epic 22 figma');
    await bekle(
      `window.__kararGoruldu || (document.body?.innerText || '').toLocaleLowerCase('tr').includes('karar gönderildi')`,
      'figma sonrası "karar gönderildi" görünür',
    );

    // Senaryo 4: "Reddet (not)" — boş not sunucuya gitmez; not yazılıp basılınca /api/karar'a red gider ve "karar gönderildi" görünür
    await degerlendir(`document.querySelector('#sol [data-epic="23"]').click()`);
    // Epic 22'de de Reddet var: sağ bölme Epic 23'e geçene kadar bekle (yükte yarış).
    await bekle(`!!document.querySelector('#sag form[data-epic="23"]') && !document.querySelector('#sag form[data-epic="22"]')`, 'sağ bölme Epic 23');
    await bekle(
      `(() => {
        const b = document.querySelector('#sag [data-epic-karar="red"]')
          || [...document.querySelectorAll('#sag button, #sag wa-button')].find((el) => /reddet/i.test(el.textContent || ''));
        return !!b;
      })()`,
      'Epic 23 Reddet düğmesi',
    );

    // Sınır: boş notla Reddet sunucuya gitmemeli
    await degerlendir(`(() => {
      const b = document.querySelector('#sag [data-epic-karar="red"]')
        || [...document.querySelectorAll('#sag button, #sag wa-button')].find((el) => /reddet/i.test(el.textContent || ''));
      b.click();
    })()`);
    await uyu(250);
    assert.equal(kararKayitlari().some((k) => k.epic === '23'), false, 'boş notlu ret sunucuya gönderilmez');

    // Başarı: not yazılıp Reddet'e basılır
    const redBulundu = await degerlendir(`(() => {
      window.__kararGoruldu = false;
      const b = document.querySelector('#sag [data-epic-karar="red"]')
        || [...document.querySelectorAll('#sag button, #sag wa-button')].find((el) => /reddet/i.test(el.textContent || ''));
      if (!b) return false;
      const form = b.closest('form');
      let kutu = form ? form.querySelector('wa-textarea[name="metin"], wa-input[name="metin"], textarea[name="metin"], input[name="metin"], wa-textarea, textarea, input[type="text"], input:not([type])') : null;
      if (!kutu) {
        let kap = b.parentElement;
        while (kap && kap.id !== 'sag' && !kutu) {
          kutu = [...kap.querySelectorAll('wa-textarea, wa-input, textarea, input[type="text"], input:not([type])')].find((el) => !el.closest('form.karar')) || null;
          kap = kap.parentElement;
        }
      }
      if (!kutu) {
        kutu = [...document.querySelectorAll('#sag wa-textarea, #sag wa-input, #sag textarea, #sag input[type="text"], #sag input:not([type])')].find((el) => !el.closest('form.karar')) || null;
      }
      if (!kutu) return false;
      kutu.value = 'Kapsamı daraltalım';
      kutu.dispatchEvent(new Event('input', { bubbles: true }));
      b.click();
      if ((document.body?.innerText || '').toLocaleLowerCase('tr').includes('karar gönderildi')) window.__kararGoruldu = true;
      return true;
    })()`);
    assert.equal(redBulundu, true, 'notlu ret alanı ve düğmesi bulunur');
    await kararBekle((l) => l.some((k) => k.epic === '23' && k.tur === 'red' && k.metin === 'Kapsamı daraltalım'), 'Epic 23 red');
    await bekle(
      `window.__kararGoruldu || (document.body?.innerText || '').toLocaleLowerCase('tr').includes('karar gönderildi')`,
      'red sonrası "karar gönderildi" görünür',
    );

    // Sınır: durumu gelistirme olan Epic'te analiz/tasarım karar düğmeleri görünmez
    await degerlendir(`document.querySelector('#sol [data-epic="20"]').click()`);
    await bekle(`(document.getElementById('sag')?.innerText || '').includes('Mevcut story')`, 'Epic 20 açılır');
    assert.equal(await degerlendir(`!!document.querySelector('#sag [data-epic-karar="onay"]')`), false, 'geliştirmedeki Epic onay düğmesi göstermez');
    assert.equal(await degerlendir(`!!document.querySelector('#sag [data-epic-karar="figma"]')`), false, 'geliştirmedeki Epic figma düğmesi göstermez');

    assert.deepEqual(istisnalar.filter(Boolean), [], 'çalışma zamanı JS hatası olmamalı');
    ws.close();
  } finally {
    c.kill();
    await uyu(300);
  }
  console.log('uygulama-epic-karar gerçek pencere ok');
}

console.log('uygulama-epic-karar ok');
