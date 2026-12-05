// Tüketim okuyucu: bir worktree'de koşan opencode oturumlarının token ve maliyetini opencode veritabanından okur.
// Yalnız okur (readOnly); veritabanı yoksa, tablo yoksa ya da oturum yoksa null döner; hata fırlatmaz.
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Varsayılan opencode veritabanı: OPENCODE_DB ortam değişkeni varsa o, yoksa ~/.local/share/opencode/opencode.db
export function opencodeDb() {
  return process.env.OPENCODE_DB || join(homedir(), '.local', 'share', 'opencode', 'opencode.db');
}

// dizin'e ait oturumlar (session.directory === dizin) ve bunların parent_id ile bağlı alt oturumları.
// Dönüş: toplam token/maliyet ve oturum kimlikleri (ilk kimlik ana oturum); eşleşen oturum yoksa null.
export function opencodeOturumu(dbYolu, dizin) {
  let db;
  try {
    if (!existsSync(dbYolu)) return null;
    db = new DatabaseSync(dbYolu, { readOnly: true });
    const tablo = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'session'").get();
    if (!tablo) return null;
    const satirlar = db.prepare(`
      WITH RECURSIVE k(id) AS (
        SELECT id FROM session WHERE directory = ?
        UNION
        SELECT s.id FROM session s JOIN k ON s.parent_id = k.id
      )
      SELECT s.id, s.cost, s.tokens_input, s.tokens_output, s.tokens_reasoning, s.tokens_cache_read, s.tokens_cache_write
      FROM session s JOIN k ON s.id = k.id
      ORDER BY s.rowid`).all(dizin);
    if (!satirlar.length) return null;
    const t = { giris: 0, cikis: 0, akil: 0, cacheOkuma: 0, cacheYazma: 0, maliyet: 0 };
    for (const s of satirlar) {
      t.giris += Number(s.tokens_input ?? 0);
      t.cikis += Number(s.tokens_output ?? 0);
      t.akil += Number(s.tokens_reasoning ?? 0);
      t.cacheOkuma += Number(s.tokens_cache_read ?? 0);
      t.cacheYazma += Number(s.tokens_cache_write ?? 0);
      t.maliyet += Number(s.cost ?? 0);
    }
    return {
      token: t.giris + t.cikis + t.akil + t.cacheOkuma + t.cacheYazma,
      giris: t.giris,
      cikis: t.cikis,
      akil: t.akil,
      cacheOkuma: t.cacheOkuma,
      cacheYazma: t.cacheYazma,
      maliyet: t.maliyet,
      oturumlar: satirlar.map((s) => s.id),
    };
  } catch {
    return null;
  } finally {
    try { db?.close(); } catch { /* kapatma hatası yok sayılır */ }
  }
}

// Git log (eskiden yeniye) → zaman pencereleri. `epic N: ac` → Epic başlangıcı, `epic N: gelistir` → geliştirme başlangıcı,
// `adım M: …` → story M'nin bitişi. Story başlangıcı: aynı Epic'in bir önceki story bitişi ya da gelistir.
// storyEpic: { [story]: epic } eşlemesi; eşlenmeyen story son görülen geliştirmenin Epic'ine düşer.
// Dönüş: { storyler: [{ story (sayı), epic (dize), bas, bit }], planlama: [{ epic, bas, bit }] } (ms).
export function storyPencereleri(commitler, storyEpic = {}) {
  const epicAc = new Map();
  const epicGelistir = new Map();
  const epicSon = new Map();
  const storyler = [];
  let sonEpic = null;
  for (const { ts, konu } of commitler) {
    const metin = konu ?? '';
    const e = /^epic (\d+): (ac|gelistir)\b/.exec(metin);
    if (e) {
      const epic = e[1];
      if (e[2] === 'ac') {
        if (!epicAc.has(epic)) epicAc.set(epic, ts);
      } else if (!epicGelistir.has(epic)) {
        epicGelistir.set(epic, ts);
        epicSon.set(epic, ts);
        sonEpic = epic;
      }
      continue;
    }
    const a = /^adım (\d+):/.exec(metin);
    if (!a) continue;
    const story = Number(a[1]);
    const epic = storyEpic[story] != null ? String(storyEpic[story]) : sonEpic;
    const bas = (epic != null && epicSon.get(epic)) || (epic != null && epicAc.get(epic)) || 0;
    storyler.push({ story, epic, bas, bit: ts });
    if (epic != null) epicSon.set(epic, ts);
  }
  const planlama = [...epicGelistir].map(([epic, bit]) => ({ epic, bas: epicAc.get(epic) ?? 0, bit }));
  return { storyler, planlama };
}

const kova = () => ({ ana: 0, altajan: 0, modeller: {} });

// Claude oturum satırlarını pencerelere bağlar. Story penceresi (bas, bit], planlama [bas, bit).
// haricOturumlar (ör. kodcu claude oturumu, planlayıcıya ikinci kez sayılmasın diye) hiç sayılmaz.
// Hiçbir pencereye düşmeyen ya da zamanı olmayan satır "bilinmeyen"e gider. Tahmini: yaklasik = true.
export function bagla(kayitlar, pencereler, haricOturumlar = []) {
  const haric = new Set(haricOturumlar);
  const story = {};
  const planlama = {};
  const bilinmeyen = kova();
  for (const r of kayitlar) {
    if (r.oturum != null && haric.has(r.oturum)) continue;
    let hedef = bilinmeyen;
    if (Number.isFinite(r.ts)) {
      const s = pencereler.storyler.find((x) => r.ts > x.bas && r.ts <= x.bit);
      if (s) {
        story[s.story] ??= kova();
        hedef = story[s.story];
      } else {
        const p = pencereler.planlama.find((x) => r.ts >= x.bas && r.ts < x.bit);
        if (p) {
          planlama[p.epic] ??= kova();
          hedef = planlama[p.epic];
        }
      }
    }
    if (r.altajan) hedef.altajan += r.toplam;
    else hedef.ana += r.toplam;
    hedef.modeller[r.model] = (hedef.modeller[r.model] ?? 0) + r.toplam;
  }
  return { story, planlama, bilinmeyen, yaklasik: true };
}
