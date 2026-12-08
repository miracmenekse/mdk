// Kural tabanlı sınıflayıcılar: YZ'ye sormadan önce bakılan tablolar. Saf işlevler, yan etki yok.
// basarisizlikSinifla({ kapiCikti, sorun, kod }) → { secim, kural } | null
//   secim: kapi_yanlis | model_zayif | plan_belirsiz | ortam (mdk-karar TURLER.basarisizlik ile aynı)
// kuralSinifla(tur, girdi): mdk-karar girdi metninden ilgili sınıflayıcıyı çağırır; kural yoksa null.

const kucuk = (s) => String(s ?? '').toLocaleLowerCase('tr-TR');

// Sıra önemlidir: ilk eşleşen kazanır. alan: hangi metne bakılır (kapi = kapı çıktısı, sorun = SORUN.md).
const BASARISIZLIK_KURALLARI = [
  { ad: 'paket-yok', secim: 'ortam', alan: 'kapi', re: /ERR_MODULE_NOT_FOUND|Cannot find package|command not found|spawn \S+ ENOENT|EADDRINUSE|ENOSPC|EMFILE/ },
  { ad: 'sorun-kapi', secim: 'kapi_yanlis', alan: 'sorun', re: /(test|kapı|kapi)[^.\n]{0,40}(mantıksız|yanlış|hatalı|çelişiyor|çelişki|imkânsız|imkansız)|(mantıksız|yanlış|hatalı)[^.\n]{0,20}(test|kapı)/ },
  { ad: 'sorun-plan', secim: 'plan_belirsiz', alan: 'sorun', re: /(plan|adım|tanım)[^.\n]{0,40}(belirsiz|eksik|çelişiyor|açık değil)|belirsiz/ },
  { ad: 'assertion', secim: 'model_zayif', alan: 'kapi', re: /AssertionError|ERR_ASSERTION|Expected values to be/ },
  { ad: 'sozdizimi', secim: 'model_zayif', alan: 'kapi', re: /SyntaxError|ReferenceError|TypeError: .* is not a function/ },
];

export function basarisizlikSinifla({ kapiCikti = '', sorun = '', kod } = {}) {
  const metin = { kapi: String(kapiCikti ?? ''), sorun: sorunVar(sorun) ? kucuk(sorun) : '' };
  for (const k of BASARISIZLIK_KURALLARI) {
    const m = metin[k.alan];
    if (!m) continue;
    const re = k.alan === 'sorun' ? new RegExp(k.re.source, 'u') : k.re;
    if (re.test(m)) {
      // Projedeki bir modülü model yaratmadıysa (Cannot find module '…/x.mjs') ortam değil, model sorunu
      if (k.ad === 'paket-yok' && /Cannot find module '[^']*\.(m?js|cjs|ts)'/.test(m) && !/Cannot find package|command not found|ENOENT|EADDRINUSE/.test(m)) return { secim: 'model_zayif', kural: 'modul-yok' };
      return { secim: k.secim, kural: k.ad };
    }
  }
  return null;
}

const sorunVar = (s) => Boolean(String(s ?? '').trim()) && !/^\(yok\)$/.test(String(s).trim());

// mdk-adim'in karar girdisi: "Son kapı çıktısı:\n…\n\nSORUN.md:\n…\n\nAdım:\n…". Başka biçim → tamamı kapı çıktısı.
export function basarisizlikGirdisi(girdi) {
  const s = String(girdi ?? '');
  const m = s.match(/^Son kapı çıktısı:\n([\s\S]*?)\n\nSORUN\.md:\n([\s\S]*?)(?:\n\nAdım:\n[\s\S]*)?$/);
  return m ? { kapiCikti: m[1], sorun: m[2] } : { kapiCikti: s, sorun: '' };
}

// Panel yorumu: kısa ve tek anlamlı yorumlar sözcük tablosuyla; uzun ya da çelişkili olan null (→ model).
// Sözcük sınırı Türkçe harflerle (\p{L}); ekler için kök + isteğe bağlı ek.
const S = (kokler) => new RegExp(`(?<![\\p{L}])(?:${kokler})(?![\\p{L}])`, 'u');
const YORUM_KURALLARI = {
  red: S('hayır|olmaz|olmamış|reddet\\p{L}*|istemiyorum|vazgeç\\p{L}*|iptal|beğenmedim|kabul etmiyorum|yanlış'),
  onay: S('tamam\\p{L}*|onay\\p{L}*|evet|olur|uygun|güzel|harika|süper|devam|geliştir|başla|kabul(?! etmiyorum)'),
  degisiklik: S('değiştir\\p{L}*|ekle\\p{L}*|kaldır\\p{L}*|sil|düzelt\\p{L}*|büyüt|küçült|taşı|yeniden adlandır'),
};
const UZUN = 14; // sözcük: bundan uzun yorum belirsiz sayılır (soru hariç)

export function yorumSinifla(metin) {
  const t = kucuk(metin).trim();
  if (!t) return null;
  if (/\?\s*$/.test(t)) return { secim: 'soru', kural: 'soru-isareti' };
  if (t.split(/\s+/).length > UZUN) return null;
  const red = YORUM_KURALLARI.red.test(t), onay = YORUM_KURALLARI.onay.test(t), degis = YORUM_KURALLARI.degisiklik.test(t);
  if (red && !onay) return { secim: 'red', kural: 'red-sozcugu' };
  if (onay && !red && !degis) return { secim: 'onay', kural: 'onay-sozcugu' };
  if (degis && !red) return { secim: 'degisiklik', kural: 'degisiklik-sozcugu' };
  return null;
}

export function kuralSinifla(tur, girdi) {
  if (tur === 'basarisizlik') return basarisizlikSinifla(basarisizlikGirdisi(girdi));
  if (tur === 'yorum') return yorumSinifla(girdi);
  return null;
}
