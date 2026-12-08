// Paralel koşu için story bağımsızlık hesabı: dosya çakışması, bağlı adımlar ve model tavanı.
// Yan etkisiz: yalnız saf hesaplama ve dışa aktarım.
import { adimBlogu, modelListesi, planSatiri } from './mdk-ortak.mjs';

const ORTAK_DOSYALAR = new Set(['PLAN.md', 'test/hepsi.mjs', 'package.json']);

const UZANTILAR = [
  'mjs', 'cjs', 'js', 'ts', 'jsx', 'tsx',
  'json', 'jsonl', 'md', 'html', 'htm', 'css', 'scss',
  'sh', 'bash', 'zsh', 'yml', 'yaml', 'toml',
  'ini', 'cfg', 'conf', 'lock', 'sql', 'svg', 'xml', 'txt',
  'py', 'go', 'rs', 'java', 'c', 'cpp', 'h',
].join('|');

// `- Ne:` satırındaki satır aralıklı (`yol:1-50`) ya da bilinen uzantılı dosya yollarını ayıklar.
const YOL_RE = new RegExp(
  `(?<=^|[\\s\`(\\[,"';])(?:((?:\\.\\/)?(?:\\.[A-Za-z0-9_.-]+|[A-Za-z0-9_][A-Za-z0-9_./-]*[./][A-Za-z0-9_.-]+)):\\d+(?:-\\d+)?(?:,\\d+(?:-\\d+)?)*|((?:\\.\\/)?\\.?[A-Za-z0-9_][A-Za-z0-9_./-]*\\.(?:${UZANTILAR})))(?=$|[\\s\`)\\],;!?'"]|\\.(?=$|\\s|\`))`,
  'g',
);

function neYollari(neSatiri) {
  if (!neSatiri) return [];
  const bulunan = new Set();
  for (const m of neSatiri.matchAll(YOL_RE)) {
    const ham = (m[1] || m[2] || '').replace(/^\.\//, '');
    if (ham && /[A-Za-z]/.test(ham)) bulunan.add(ham);
  }
  return [...bulunan];
}

function bagliNumaralari(blok) {
  const m = blok.match(/^\s*-\s*Bağlı:\s*(.*)$/m);
  if (!m) return [];
  const sayilar = new Set();
  for (const x of m[1].matchAll(/\d+/g)) {
    sayilar.add(Number(x[0]));
  }
  return [...sayilar];
}

// Adım bloğundan dokunulan dosyaları, bağlı story numaralarını ve tekil koşu durumunu döner.
// `- Ne:` satırı ve altındaki daha girintili satırlar (bir sonraki kardeş `- Alan:` satırına kadar).
function neMetni(metin) {
  const satirlar = metin.split(/\r?\n/);
  const i = satirlar.findIndex((s) => /^\s*-\s*Ne:/.test(s));
  if (i < 0) return '';
  const girinti = satirlar[i].match(/^\s*/)[0].length;
  const parca = [satirlar[i].replace(/^\s*-\s*Ne:\s*/, '')];
  for (let j = i + 1; j < satirlar.length; j++) {
    const s = satirlar[j];
    if (!s.trim()) continue;
    if (s.match(/^\s*/)[0].length <= girinti) break;
    parca.push(s);
  }
  return parca.join('\n');
}

// `- Kapı:` komutlarındaki `node <yol>` betik yolları (`node -e` yol değildir).
function kapiYollari(metin) {
  const bulunan = new Set();
  for (const m of metin.matchAll(/^\s*-\s*Kapı:\s*(.*)$/gm)) {
    for (const k of m[1].matchAll(/\bnode\s+(?!-)(\.?\/?[A-Za-z0-9_][A-Za-z0-9_./-]*\.(?:mjs|cjs|js|sh))/g)) bulunan.add(k[1].replace(/^\.\//, ''));
  }
  return [...bulunan];
}

export function storyDosyalari(blok) {
  const metin = String(blok || '');
  const neDosyalari = neYollari(neMetni(metin));
  const dosyalar = [...new Set([...neDosyalari, ...kapiYollari(metin)])];
  const bagli = bagliNumaralari(metin);
  // Ne yolu olmayan story tekil kalır; ortak dosyaya (kapıdaki test/hepsi.mjs dahil) dokunan da tekil
  const tekil = neDosyalari.length === 0 || dosyalar.some((d) => ORTAK_DOSYALAR.has(d));
  return { dosyalar, bagli, tekil };
}

// Görev kod ∪ Görev eskale içindeki farklı model sayısını, yoksa Modeller satırını döner (en az 1).
export function paralelTavan(plan) {
  const metin = String(plan || '');
  const kod = modelListesi(planSatiri(metin, 'Görev kod'));
  const eskale = modelListesi(planSatiri(metin, 'Görev eskale'));
  const gorevModelleri = new Set([...kod, ...eskale]);
  if (gorevModelleri.size > 0) return gorevModelleri.size;
  const genelModeller = new Set(modelListesi(planSatiri(metin, 'Modeller')));
  return Math.max(1, genelModeller.size);
}

// Sıradaki story numaralarından şimdi başlatılabilecek olanları sırayla döner.
export function baslatilabilir(plan, sira = [], calisanlar = [], tavan = paralelTavan(plan)) {
  const metin = String(plan || '');
  const bekleyenler = Array.isArray(sira) ? sira : [];
  const kosanlar = Array.isArray(calisanlar) ? calisanlar : [];
  const sinir = Number(tavan);

  if (!bekleyenler.length || !(sinir > 0) || kosanlar.length >= sinir) return [];

  const bilgiAl = (no) => storyDosyalari(adimBlogu(metin, no));
  const kosanBilgileri = kosanlar.map(bilgiAl);

  // Çalışan bir story tekilse bitene kadar yanına başka story başlatılmaz.
  if (kosanBilgileri.some((b) => b.tekil)) return [];

  const aktifVeBekleyen = new Set([...kosanlar.map(Number), ...bekleyenler.map(Number)]);
  const tutuluDosyalar = new Set();
  for (const b of kosanBilgileri) {
    for (const d of b.dosyalar) tutuluDosyalar.add(d);
  }

  const secilenler = [];

  for (let i = 0; i < bekleyenler.length; i++) {
    if (kosanlar.length + secilenler.length >= sinir) break;

    const no = bekleyenler[i];
    const bilgi = bilgiAl(no);
    const bagliEngeli = bilgi.bagli.some((b) => aktifVeBekleyen.has(b));

    if (bilgi.tekil) {
      if (i === 0 && kosanlar.length === 0 && !bagliEngeli) {
        return [no];
      }
      // Tekil story bekliyorsa kendinden sonra gelen hiçbir story onu sollayamaz.
      break;
    }

    const dosyaCakismasi = bilgi.dosyalar.some((d) => tutuluDosyalar.has(d));
    if (!bagliEngeli && !dosyaCakismasi) {
      secilenler.push(no);
    }

    // Başlatılsa da beklese de kendinden sonraki story'ler bu story'nin dosyalarıyla çakışamaz.
    for (const d of bilgi.dosyalar) tutuluDosyalar.add(d);
  }

  return secilenler;
}
