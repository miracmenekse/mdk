// Kapı: adım 390 — Pano'dan açılan Proje sohbeti ekranı genel terminali bağlar, sürdürür ve sıfırlar.
// Sahte DOM ve kayıtlı mdk.terminal kullanılır; sahte DOM'da xterm kurulmaz, bağ data-anahtar ile denetlenir.
// Kapı: node test/uygulama-sohbet-ekran.test.mjs
import assert from 'node:assert/strict';
import { uyu } from './yardim.mjs';

const { panoHtml } = await import('../uygulama/ekran/pano.mjs');
const { ekraniKur } = await import('../uygulama/ekran/ekran.mjs');

// --- Küçük sahte DOM: innerHTML içinden id, sınıf ve öznitelik seçicilerini çözer ---
function ayristir(metin) {
  const harita = {};
  const re = /([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;
  let m;
  while ((m = re.exec(metin))) harita[m[1]] = m[2] ?? m[3] ?? m[4] ?? '';
  return harita;
}

function parcaEslesir(el, parca) {
  const etiket = (parca.match(/^([a-zA-Z][\w-]*)/) || [])[1];
  if (etiket && String(el.tagName).toLowerCase() !== etiket.toLowerCase()) return false;
  const kimlik = (parca.match(/#([\w-]+)/) || [])[1];
  if (kimlik && el.getAttribute('id') !== kimlik) return false;
  const sinifRe = /\.([\w-]+)/g;
  let m;
  while ((m = sinifRe.exec(parca))) if (!el.classList.contains(m[1])) return false;
  const ozRe = /\[([^\]]+)\]/g;
  while ((m = ozRe.exec(parca))) {
    const ic = m[1];
    const esit = ic.indexOf('=');
    if (esit === -1) {
      if (!el.hasAttribute(ic.trim())) return false;
    } else {
      const ad = ic.slice(0, esit).trim();
      const deger = ic.slice(esit + 1).trim().replace(/^["']|["']$/g, '');
      if (el.getAttribute(ad) !== deger) return false;
    }
  }
  return true;
}

function eslesir(el, secici) {
  return secici.split(',').some((parca) => parcaEslesir(el, parca.trim()));
}

function hedefOlustur(etiket, hamOzellik, icerik) {
  const ozellik = ayristir(hamOzellik);
  const dataset = {};
  for (const [ad, deger] of Object.entries(ozellik)) {
    if (ad.startsWith('data-')) dataset[ad.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = deger;
  }
  const el = {
    tagName: etiket.toUpperCase(),
    dataset,
    textContent: icerik.replace(/<[^>]*>/g, '').trim(),
    style: { setProperty() {}, removeProperty() {} },
    classList: {
      contains: (sinif) => String(ozellik.class ?? '').split(/\s+/).includes(sinif),
      add() {}, remove() {}, toggle() {},
    },
    hasAttribute: (ad) => Object.prototype.hasOwnProperty.call(ozellik, ad),
    getAttribute: (ad) => (Object.prototype.hasOwnProperty.call(ozellik, ad) ? ozellik[ad] : null),
    setAttribute(ad, deger) { ozellik[ad] = String(deger); },
    removeAttribute(ad) { delete ozellik[ad]; },
    closest(secici) { return eslesir(el, secici) ? el : null; },
    matches(secici) { return eslesir(el, secici); },
    addEventListener() {},
    removeEventListener() {},
    appendChild() {},
    insertAdjacentHTML() {},
    querySelector(secici) { return bul(el.innerHTML, secici); },
    querySelectorAll(secici) { return bulHepsi(el.innerHTML, secici); },
  };
  Object.defineProperty(el, 'innerHTML', {
    get() { return el._html ?? ''; },
    set(v) { el._html = String(v ?? ''); },
  });
  el._html = icerik;
  return el;
}

function bulHepsi(html, secici) {
  // Her açılış etiketini (iç içe olanlar dahil) dolaşır; içeriği aynı adlı etiketlerin derinliğini sayarak bulur.
  const sonuc = [];
  const acilis = /<([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;
  let m;
  while ((m = acilis.exec(html))) {
    const ad = m[1];
    const bas = m.index + m[0].length;
    const etiketRe = new RegExp(`<(/?)${ad}(?=[\\s>/])(?:"[^"]*"|'[^']*'|[^>"'])*>`, 'gi');
    etiketRe.lastIndex = bas;
    let derinlik = 1;
    let son = -1;
    let t;
    while ((t = etiketRe.exec(html))) {
      derinlik += t[1] ? -1 : 1;
      if (derinlik === 0) { son = t.index; break; }
    }
    const icerik = son === -1 ? '' : html.slice(bas, son);
    const el = hedefOlustur(ad, m[2], icerik);
    if (eslesir(el, secici)) sonuc.push(el);
  }
  return sonuc;
}

function bul(html, secici) {
  return bulHepsi(html, secici)[0] ?? null;
}

function sahteDom() {
  const kutu = (id) => {
    const el = {
      id,
      textContent: '',
      dinleyiciler: {},
      addEventListener(tur, f) { (this.dinleyiciler[tur] ||= []).push(f); },
      removeEventListener() {},
      insertAdjacentHTML() {},
      style: { setProperty() {}, removeProperty() {} },
      classList: { contains: () => false, toggle() {}, add() {}, remove() {} },
      matches: () => false,
      closest: () => null,
      querySelector(secici) { return bul(el.innerHTML, secici); },
      querySelectorAll(secici) { return bulHepsi(el.innerHTML, secici); },
    };
    Object.defineProperty(el, 'innerHTML', {
      get() { return el._html ?? ''; },
      set(v) { el._html = String(v ?? ''); },
    });
    return el;
  };
  const elemanlar = { sol: kutu('sol'), orta: kutu('orta'), sag: kutu('sag'), durum: kutu('durum') };
  const belge = { getElementById: (id) => elemanlar[id] ?? null, addEventListener() {}, title: '' };
  return { belge, elemanlar };
}

function tikla(kap, hedef) {
  const olay = { target: hedef, preventDefault() {}, stopPropagation() {} };
  for (const f of kap.dinleyiciler.click ?? []) f(olay);
}

const bekle = async (kosul, mesaj) => {
  for (let i = 0; i < 150; i++) {
    if (await kosul()) return;
    await uyu(10);
  }
  throw new Error(mesaj);
};

const DURUM = {
  plan: { ayarlar: {}, kategoriler: [] },
  gecmis: [],
  depo: { var: false, surum: null, yayimlanmamis: [] },
  claude: { var: true, modeller: [] },
};

// mdk.terminal çağrılarını sırayla kaydeder; tampon boş, oturum kapalı döner.
function sahteMdk() {
  const cagrilar = [];
  const terminalCagrilari = [];
  const mdk = {
    api: async (yol) => {
      cagrilar.push(yol);
      if (yol === '/api/durum') return structuredClone(DURUM);
      if (yol.startsWith('/api/maliyet')) return { abonelikler: [] };
      if (yol === '/api/orca') return { hazir: false };
      return { tamam: true };
    },
    olay: () => () => {},
    terminal: {
      ac: async (govde) => { terminalCagrilari.push(['ac', govde]); return { tamam: true }; },
      durdur: async (govde) => { terminalCagrilari.push(['durdur', govde]); return { tamam: true }; },
      yaz: async () => ({ tamam: true }),
      boyut: async () => ({ tamam: true }),
      tampon: async () => ({ acik: false, tampon: '' }),
      veri: () => () => {},
      cikis: () => () => {},
    },
  };
  return { mdk, cagrilar, terminalCagrilari };
}

const VERI = { onayBekleyen: [], kosular: [], maliyet: null, olaylar: [] };

// Senaryo 1: Pano çizimi → başlığın altında, formun dışında "Proje sohbeti" düğmesi (data-sohbet-ac)
{
  const h = panoHtml(VERI);
  const dugme = bul(h, '[data-sohbet-ac]');
  assert.ok(dugme, 'Senaryo 1: Pano\'da data-sohbet-ac öznitelikli düğme var');
  assert.match(dugme.textContent, /Proje sohbeti/, 'Senaryo 1: düğmenin metni "Proje sohbeti"');
  const sira = h.indexOf('data-sohbet-ac');
  const formBas = h.indexOf('<form');
  const formSon = h.indexOf('</form>');
  assert.ok(sira < formBas || sira > formSon, 'Senaryo 1: düğme formun dışında durur');
}

// Senaryo 2: Pano'da "Proje sohbeti" tıklanır → orta bölme genel terminale bağlanır, sağda sohbet düğmeleri çıkar
{
  const s = sahteDom();
  const { mdk } = sahteMdk();
  await ekraniKur({ belge: s.belge, mdk });
  const panoDugme = bul(s.elemanlar.orta.innerHTML, '[data-sohbet-ac]');
  assert.ok(panoDugme, 'Senaryo 2: Pano\'da Proje sohbeti düğmesi var');
  tikla(s.elemanlar.orta, panoDugme);
  await bekle(() => /id=["']terminal-kap["']/.test(s.elemanlar.orta.innerHTML), 'Senaryo 2: Proje sohbeti ekranı açılmadı');
  assert.match(s.elemanlar.orta.innerHTML, /id=["']terminal-kap["']/, 'Senaryo 2: orta bölmede id="terminal-kap" var');
  assert.match(s.elemanlar.orta.innerHTML, /data-anahtar=["']genel["']/, 'Senaryo 2: terminal data-anahtar="genel" ile bağlanır');
  const acDugme = bul(s.elemanlar.sag.innerHTML, '[data-sohbet="ac"]');
  const yeniDugme = bul(s.elemanlar.sag.innerHTML, '[data-sohbet="yeni"]');
  assert.ok(acDugme, 'Senaryo 2: sağ bölmede data-sohbet="ac" düğmesi var');
  assert.match(acDugme.textContent, /Oturumu aç/, 'Senaryo 2: "ac" düğmesi "Oturumu aç" yazar');
  assert.ok(yeniDugme, 'Senaryo 2: sağ bölmede data-sohbet="yeni" düğmesi var');
  assert.match(yeniDugme.textContent, /Yeni sohbet/, 'Senaryo 2: "yeni" düğmesi "Yeni sohbet" yazar');
}

// Senaryo 3: "Oturumu aç" tıklanır → genel oturum devam eder, istem mdk-epic durum komutuyla başlar
{
  const s = sahteDom();
  const { mdk, terminalCagrilari } = sahteMdk();
  await ekraniKur({ belge: s.belge, mdk });
  tikla(s.elemanlar.orta, bul(s.elemanlar.orta.innerHTML, '[data-sohbet-ac]'));
  await bekle(() => !!bul(s.elemanlar.sag.innerHTML, '[data-sohbet="ac"]'), 'Senaryo 3: sohbet ekranı açılmadı');
  tikla(s.elemanlar.sag, bul(s.elemanlar.sag.innerHTML, '[data-sohbet="ac"]'));
  await bekle(() => terminalCagrilari.filter(([tur]) => tur === 'ac').length === 1, 'Senaryo 3: mdk.terminal.ac bir kez çağrılmadı');
  const acCagrilari = terminalCagrilari.filter(([tur]) => tur === 'ac');
  assert.equal(acCagrilari.length, 1, 'Senaryo 3: mdk.terminal.ac bir kez çağrılır');
  const govde = acCagrilari[0][1];
  assert.equal(govde.epic, 'genel', 'Senaryo 3: çağrı genel Epic içindir');
  assert.equal(govde.devam, true, 'Senaryo 3: mevcut oturum sürdürülür (devam: true)');
  assert.equal(govde.kip, 'normal', 'Senaryo 3: izin kipi normal');
  assert.match(String(govde.istem), /node mdk-epic\.mjs durum/, 'Senaryo 3: istem "node mdk-epic.mjs durum" içerir');
}

// Senaryo 4: "Yeni sohbet" → önce durdur sonra devam:false; Pano'ya dönüp yeniden açmak ac'ı tekrarlamaz
{
  const s = sahteDom();
  const { mdk, terminalCagrilari } = sahteMdk();
  const e = await ekraniKur({ belge: s.belge, mdk });
  tikla(s.elemanlar.orta, bul(s.elemanlar.orta.innerHTML, '[data-sohbet-ac]'));
  await bekle(() => !!bul(s.elemanlar.sag.innerHTML, '[data-sohbet="ac"]'), 'Senaryo 4: sohbet ekranı açılmadı');
  tikla(s.elemanlar.sag, bul(s.elemanlar.sag.innerHTML, '[data-sohbet="ac"]'));
  await bekle(() => terminalCagrilari.some(([tur]) => tur === 'ac'), 'Senaryo 4: genel oturum açılmadı');
  const acOncesi = terminalCagrilari.filter(([tur]) => tur === 'ac').length;
  tikla(s.elemanlar.sag, bul(s.elemanlar.sag.innerHTML, '[data-sohbet="yeni"]'));
  await bekle(() => terminalCagrilari.some(([tur]) => tur === 'durdur'), 'Senaryo 4: "Yeni sohbet" önce durdurmadı');
  await bekle(() => terminalCagrilari.filter(([tur]) => tur === 'ac').length > acOncesi, 'Senaryo 4: "Yeni sohbet" yeni oturum açmadı');
  const durdurSira = terminalCagrilari.findIndex(([tur]) => tur === 'durdur');
  const sonAcSira = terminalCagrilari.findLastIndex(([tur]) => tur === 'ac');
  assert.ok(durdurSira !== -1 && durdurSira < sonAcSira, 'Senaryo 4: önce durdur, sonra ac çağrılır');
  assert.deepEqual(terminalCagrilari[durdurSira][1], { epic: 'genel' }, 'Senaryo 4: durdur genel Epic\'i kapatır');
  assert.equal(terminalCagrilari[sonAcSira][1].devam, false, 'Senaryo 4: yeni sohbet devam: false ile açılır');
  const acSayisi = terminalCagrilari.filter(([tur]) => tur === 'ac').length;
  await e.panoyaDon();
  const yenidenDugme = bul(s.elemanlar.orta.innerHTML, '[data-sohbet-ac]');
  assert.ok(yenidenDugme, 'Senaryo 4: Pano\'ya dönünce Proje sohbeti düğmesi yeniden görünür');
  tikla(s.elemanlar.orta, yenidenDugme);
  await bekle(() => !!bul(s.elemanlar.sag.innerHTML, '[data-sohbet="ac"]'), 'Senaryo 4: sohbet ekranı yeniden açılmadı');
  assert.equal(terminalCagrilari.filter(([tur]) => tur === 'ac').length, acSayisi, 'Senaryo 4: yeniden açmak mdk.terminal.ac çağırmaz');
}

console.log('uygulama-sohbet-ekran ok');
process.exit(0);
