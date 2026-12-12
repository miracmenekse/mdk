// Deneme ilerleme ölçüsü ve en iyi noktadan devam (PLAN adım 363).
// Saf işlevler: kapı çıktısından kaç vakanın geçtiğini bulur, en iyi yamayı saklar ve geri uygular.
import { spawnSync } from 'node:child_process';

// Kapı metnindeki `// Senaryo N` yorumlarını dosya sırasıyla toplar.
function senaryolar(kapiMetni) {
  const s = [];
  for (const m of String(kapiMetni || '').matchAll(/\/\/\s*Senaryo\s+(\d+)/g)) s.push(Number(m[1]));
  return s;
}

// Ölçüyü (geçen vaka sayısı) dosya sırasındaki senaryo numarasına çevirir.
export function senaryoNumarasi(olcu, kapiMetni) {
  if (!Number.isFinite(olcu)) return null;
  return senaryolar(kapiMetni)[olcu] ?? null;
}

// Başarısız vakanın sırası: kaç vaka geçti. Önce çıktıdaki etikete, yoksa yığın izindeki
// satırdan geriye doğru en yakın `// Senaryo N` yorumuna bakar. Bulunamazsa null.
export function ilerlemeOlcusu(cikti, kapiMetni) {
  const metin = String(kapiMetni || '');
  const sira = senaryolar(metin);
  if (!sira.length) return null;

  const etiket = String(cikti || '').match(/Senaryo\s+(\d+)\s*:/);
  if (etiket) {
    const i = sira.indexOf(Number(etiket[1]));
    if (i >= 0) return i;
  }

  const satirlar = metin.split(/\r?\n/);
  for (const m of String(cikti || '').matchAll(/\.(?:mjs|js|cjs|ts|tsx):(\d+):(\d+)/g)) {
    const no = Number(m[1]);
    for (let i = Math.min(no, satirlar.length) - 1; i >= 0; i--) {
      const y = satirlar[i].match(/\/\/\s*Senaryo\s+(\d+)/);
      if (!y) continue;
      const k = sira.indexOf(Number(y[1]));
      if (k >= 0) return k;
      break; // yorum var ama sırada yok: bu yığın karesini atla
    }
  }
  return null;
}

// En iyi durum: yalnız kurcalama yoksa ve ölçü ilerlediyse yamayı saklar.
export function enIyiDurum() {
  let olcu = -1, yama = '';
  return {
    get olcu() { return olcu; },
    get yama() { return yama; },
    guncelle({ olcu: o, yama: y, kurcalama } = {}) {
      if (kurcalama || o === null || o === undefined) return false;
      if (!(o > olcu)) return false;
      olcu = o; yama = y || '';
      return true;
    },
  };
}

// Saklanan yamayı indekse ve çalışma kopyasına uygular; başarısızsa false (temiz başlanır).
export function yamaUygula(kok, yama) {
  if (!yama || !String(yama).trim()) return false;
  const r = spawnSync('git', ['apply', '--index', '--binary'], { cwd: kok || process.cwd(), input: yama, encoding: 'utf8' });
  return r.status === 0;
}
