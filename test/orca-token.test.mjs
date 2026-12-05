// Kapı: story 240 — Orca işçisinin token'ı opencode veritabanından (worktree yoluyla) kayda yazılır
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { KOK, gecici, join, kos, metrikler, oku } from './yardim.mjs';
import { orcaProje } from './orca-sahte.mjs';
import { opencodeOturumu } from '../mdk-tuketim.mjs';

const kosu = (P, ek) => kos(join(KOK, 'mdk-orca.mjs'), ['kos', '1'], { cwd: P.R, env: { STUB_DIR: P.T, MDK_ORCA: join(P.T, 'orca.mjs'), SURE: '20', ...ek } });
const orcaKaydi = (P) => metrikler(join(P.R, 'metrikler.jsonl')).filter((x) => x.yurutucu === 'orca');

// Senaryo 1: Orca işçisi bir worktree'de çalıştı → kayda o worktree'nin token'ı, maliyeti ve oturum kimliği
{
  const P = orcaProje({ yaz: { 'cikti.txt': 'tamam\n' }, opencodeDb: true });
  const db = join(P.T, 'opencode.db');
  const s = kosu(P, { OPENCODE_DB: db });
  assert.equal(s.kod, 0, s.cikti);
  const m = orcaKaydi(P);
  assert.equal(m.length, 1, oku(join(P.R, 'metrikler.jsonl')));
  assert.equal(m[0].token, 100 + 20 + 5 + 1000 + 50, 'beş token sütununun toplamı');
  assert.equal(m[0].maliyet, 0.25);
  assert.equal(m[0].oturum, 'ses_isci');
  assert.ok(P.temiz(), 'kayıt ağacı kirletmez');
}

// Senaryo 2: veritabanı yok ya da worktree'ye ait oturum yok → kayıt token'sız, koşu bozulmaz
{
  const P = orcaProje({ yaz: { 'cikti.txt': 'tamam\n' } });
  const s = kosu(P, { OPENCODE_DB: join(P.T, 'yok.db') });
  assert.equal(s.kod, 0, s.cikti);
  const m = orcaKaydi(P);
  assert.equal(m.length, 1);
  assert.equal(m[0].token, null);
  assert.equal(m[0].gecti, true);
  assert.equal(opencodeOturumu(join(P.T, 'yok.db'), '/x'), null, 'db yoksa null');
  const T = gecici('mdk-orca-token-bos-'), bos = join(T, 'bos.db');
  const d = new DatabaseSync(bos); d.exec('create table session (id text, parent_id text, directory text, cost real, tokens_input integer, tokens_output integer, tokens_reasoning integer, tokens_cache_read integer, tokens_cache_write integer, time_created integer)'); d.close();
  assert.equal(opencodeOturumu(bos, '/x'), null, 'oturum yoksa null');
}

// Senaryo 3: başka bir worktree'nin oturumu da veritabanında → yalnız bu worktree'ninki sayılır
{
  const T = gecici('mdk-orca-token-iki-'), yol = join(T, 'o.db');
  const d = new DatabaseSync(yol);
  d.exec('create table session (id text, parent_id text, directory text, cost real, tokens_input integer, tokens_output integer, tokens_reasoning integer, tokens_cache_read integer, tokens_cache_write integer, time_created integer)');
  const ek = d.prepare('insert into session values (?,?,?,?,?,?,?,?,?,?)');
  ek.run('a', null, '/wt/mdk-1', 0.1, 10, 2, 0, 100, 5, 1);
  ek.run('b', null, '/wt/mdk-1-baska', 5, 9999, 9999, 0, 0, 0, 2);
  ek.run('c', null, '/wt/mdk-1/alt', 5, 7777, 0, 0, 0, 0, 3);
  d.close();
  const o = opencodeOturumu(yol, '/wt/mdk-1');
  assert.equal(o.token, 117);
  assert.equal(o.giris, 10);
  assert.equal(o.cikis, 2);
  assert.equal(o.cacheOkuma, 100);
  assert.equal(o.cacheYazma, 5);
  assert.equal(o.maliyet, 0.1);
  assert.deepEqual(o.oturumlar, ['a']);
}
console.log('orca-token.test ok');
