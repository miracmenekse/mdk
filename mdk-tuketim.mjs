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
