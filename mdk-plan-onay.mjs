// Onaylanan plandaki story bloklarını PLAN.md'nin Epic bölümüne yazmak için yardımcılar.
// İçe aktarımda yan etki yok; yalnız Node yerleşikleri ve mdk-senaryo.mjs kullanılır.
import { senaryolar } from './mdk-senaryo.mjs';
import { numaraAyir } from './mdk-fsm.mjs';

const STORY_RE = /^- \[ \] (\d+)\.\s+(.+)$/;

// Plandaki story blokları: `- [ ] N.` satırı + altındaki girintili satırlar.
// Blok bir sonraki story satırında, boş olmayan girintisiz satırda ya da `#` başlığında biter.
export function planStoryleri(metin) {
  const satirlar = String(metin).split(/\r?\n/);
  const sonuc = [];
  let i = 0;
  while (i < satirlar.length) {
    const m = STORY_RE.exec(satirlar[i]);
    if (!m) { i++; continue; }
    const bas = i;
    i++;
    while (i < satirlar.length) {
      const s = satirlar[i];
      if (s.startsWith('#') || STORY_RE.test(s)) break;
      if (s.trim() !== '' && !/^\s/.test(s)) break;
      i++;
    }
    let son = i;
    while (son > bas + 1 && satirlar[son - 1].trim() === '') son--;
    const blok = satirlar.slice(bas, son).join('\n');
    const kabullar = [...blok.matchAll(/^\s*-\s+Kabul:\s*(.*)$/gm)];
    const kapilar = [...blok.matchAll(/^\s*-\s+Kapı:\s*(.*)$/gm)];
    const son1 = (liste) => (liste.length ? liste[liste.length - 1][1].trim() || null : null);
    sonuc.push({
      no: Number(m[1]),
      baslik: m[2],
      blok,
      kabul: son1(kabullar),
      kapi: son1(kapilar),
      senaryo: senaryolar(blok).length,
    });
  }
  return sonuc;
}

// Story bloğundaki Kapı komutları (ters tırnak içinde). mdk-adim.mjs ile aynı kural: tırnaksız Kapı satırı komut sayılmaz.
export function kapiKomutlari(blok) {
  return [...String(blok).matchAll(/^\s*- Kapı: `([^`]+)/gm)].map((m) => m[1]);
}

// Çakışan story numaralarını en büyük dolu numaradan (enBuyuk ve plandaki en büyük) sonraya kaydırır.
// Yalnız plan içinde tanımlı ve enBuyuk'e eşit/küçük numaralar kaydırılır; plan dışı bağlar (ör. arşivdeki 250) değişmez.
// Kaydırılan yerler: `- [ ] N.` satırı, `- Bağlı:` listesi ve metindeki "N'e bağlı" kalıbı. Dosya satır aralıkları değişmez.
// Dönüş: { metin, esleme: [{ eski, yeni }] }; çakışma yoksa esleme boş ve metin aynıdır.
export function numaraKaydir(planMetni, enBuyuk) {
  const metin = String(planMetni);
  const taban0 = Number(enBuyuk) || 0;
  const planNolar = [...metin.matchAll(/^- \[[ xX]\] (\d+)\./gm)].map((m) => Number(m[1]));
  const cakisan = [...new Set(planNolar.filter((n) => n <= taban0))].sort((a, b) => a - b);
  if (cakisan.length === 0) return { metin, esleme: [] };

  const yeniler = numaraAyir({ sonNo: Math.max(taban0, ...planNolar) }, cakisan.length);
  const harita = new Map(cakisan.map((eski, i) => [eski, yeniler[i]]));
  const sayiDegistir = (s) => String(harita.get(Number(s)) ?? s);

  const yeniMetin = metin
    .replace(/^(- \[[ xX]\] )(\d+)(\.)/gm, (_, on, n, nokta) => `${on}${sayiDegistir(n)}${nokta}`)
    .replace(/^(\s*-\s+Bağlı:)(.*)$/gm, (_, on, govde) => `${on}${govde.replace(/\d+/g, sayiDegistir)}`)
    .replace(/(\d+)(?=['’]\S* bağlı)/gu, (n) => sayiDegistir(n));

  return {
    metin: yeniMetin,
    esleme: cakisan.map((eski) => ({ eski, yeni: harita.get(eski) })),
  };
}

// Planda "## Hazır çözüm" (2–3 # düzeyi) bölümünün gövdesi; dolu değilse null.
export function hazirCozumBolumu(metin) {
  const satirlar = String(metin).split(/\r?\n/);
  const bas = satirlar.findIndex((s) => /^#{2,3}[ \t]+hazır çözüm[ \t]*$/.test(s.toLocaleLowerCase('tr')));
  if (bas < 0) return null;
  let son = satirlar.length;
  for (let i = bas + 1; i < satirlar.length; i++) {
    if (satirlar[i].startsWith('#')) { son = i; break; }
  }
  const govde = satirlar.slice(bas + 1, son).join('\n').trim();
  return govde === '' ? null : govde;
}

// Story bloğuna, son "- Kabul:" satırının hemen altına "- Kabul onayı: evet" ekler (varsa dokunmaz).
function kabulOnayli(blok) {
  if (/^\s*-\s+Kabul onayı:/m.test(blok)) return blok;
  const satirlar = blok.split('\n');
  let son = -1;
  satirlar.forEach((s, i) => { if (/^\s*-\s+Kabul:/.test(s)) son = i; });
  if (son < 0) return blok;
  const girinti = /^(\s*)/.exec(satirlar[son])[1];
  satirlar.splice(son + 1, 0, `${girinti}- Kabul onayı: evet`);
  return satirlar.join('\n');
}

// PLAN metninde `## Epic <no>` bölümünün sonuna story bloklarını yazar.
export function planiUygula(plan, no, storyler) {
  const satirlar = String(plan).split(/\r?\n/);
  const idx = satirlar.findIndex((s) => {
    const m = /^##\s+(?:Epic|Faz)\s+(\S+)/.exec(s);
    return m !== null && m[1] === String(no);
  });
  if (idx < 0) throw new Error('Epic yok');
  let end = satirlar.length;
  for (let i = idx + 1; i < satirlar.length; i++) {
    if (/^##\s/.test(satirlar[i])) { end = i; break; }
  }
  let p = end;
  while (p - 1 > idx && satirlar[p - 1].trim() === '') p--;
  const eklenecek = [];
  for (const s of storyler) eklenecek.push('', ...kabulOnayli(s.blok).split('\n'));
  satirlar.splice(p, 0, ...eklenecek);
  return satirlar.join('\n');
}
