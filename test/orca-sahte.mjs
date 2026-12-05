// Sahte `orca` komutu (Epic 59 kapıları için; kapı değil, yardımcı). Gerçek Orca 1.4.273 JSON biçimini taklit eder.
// Her çağrı argv'yi <STUB_DIR>/orca.log'a JSON satırı olarak yazar. Davranış <STUB_DIR>/orca-ayar.json ile:
//   kapali: runtime erişilemez | repoVar: repo add "zaten var" hatası verir | yaz: {dosya: içerik} işçinin worktree'ye yazdıkları
//   commit: işçi worktree'de kendisi commit eder | bitmez: check boş döner | zamanAsimi: check hata döner | sonuc: worker_done outcome
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function orcaSahte(D) {
  const yol = join(D, 'orca.mjs');
  writeFileSync(yol, `import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const A = process.argv.slice(2), D = process.env.STUB_DIR;
const ayar = fs.existsSync(D + '/orca-ayar.json') ? JSON.parse(fs.readFileSync(D + '/orca-ayar.json', 'utf8')) : {};
fs.appendFileSync(D + '/orca.log', JSON.stringify(A) + '\\n');
const al = (b) => (A.includes(b) ? A[A.indexOf(b) + 1] : '');
const ok = (result) => { console.log(JSON.stringify({ ok: true, result })); process.exit(0); };
const hata = (code, message) => { console.log(JSON.stringify({ ok: false, error: { code, message } })); process.exit(1); };
const komut = A[1] && !A[1].startsWith('--') ? A[0] + ' ' + A[1] : A[0];
const git = (cwd, ...a) => spawnSync('git', a, { cwd, encoding: 'utf8' });
if (komut === 'status') ok({ app: { running: !ayar.kapali }, runtime: { state: ayar.kapali ? 'stopped' : 'ready', reachable: !ayar.kapali } });
if (komut === 'repo add') { if (ayar.repoVar) hata('repo_already_exists', 'Repository is already added'); ok({ repo: { id: 'repo_1', path: al('--path') } }); }
if (komut === 'worktree create') {
  const ad = al('--name'), depo = al('--repo').replace(/^path:/, ''), wt = path.join(D, 'wt', ad);
  const r = git(depo, 'worktree', 'add', '-q', '-b', 't/' + ad, wt);
  if (r.status !== 0) hata('worktree_failed', r.stderr);
  ok({ worktree: { path: wt, branch: 't/' + ad } });
}
if (komut === 'terminal list') ok({ terminals: fs.existsSync(D + '/terminaller.json') ? JSON.parse(fs.readFileSync(D + '/terminaller.json', 'utf8')) : [] });
if (komut === 'terminal create') {
  const l = fs.existsSync(D + '/terminaller.json') ? JSON.parse(fs.readFileSync(D + '/terminaller.json', 'utf8')) : [];
  const t = { handle: 'term_k' + (l.length + 1), title: al('--title'), worktreePath: al('--worktree').replace(/^path:/, ''), connected: true };
  fs.writeFileSync(D + '/terminaller.json', JSON.stringify([...l, t]));
  ok({ terminal: { handle: t.handle, title: t.title } });
}
if (komut === 'orchestration worker-stop') ok({ dispatchId: al('--dispatch'), state: 'stopped' });
if (komut === 'orchestration worker-start') {
  // gerçek Orca: gönderen terminal belirsizse reddeder
  if (!al('--from')) hata('no_active_sender_terminal', 'Could not determine the calling terminal for this orchestration command. Pass --from');
  const wt = al('--worktree').replace(/^path:/, '');
  const spec = al('--spec-file') ? fs.readFileSync(al('--spec-file'), 'utf8') : al('--spec');
  fs.writeFileSync(D + '/spec.txt', spec);
  for (const [f, c] of Object.entries(ayar.yaz || {})) { fs.mkdirSync(path.dirname(path.join(wt, f)), { recursive: true }); fs.writeFileSync(path.join(wt, f), c); }
  if (ayar.commit) { git(wt, 'add', '-A'); git(wt, 'commit', '-qm', 'isci'); }
  // opencodeDb: işçi opencode oturumunu OPENCODE_DB'ye yazar (bu worktree + başka bir worktree'nin oturumu)
  if (ayar.opencodeDb && process.env.OPENCODE_DB) {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(process.env.OPENCODE_DB);
    db.exec('create table if not exists session (id text primary key, parent_id text, directory text, cost real, tokens_input integer, tokens_output integer, tokens_reasoning integer, tokens_cache_read integer, tokens_cache_write integer, time_created integer)');
    const ek = db.prepare('insert into session values (?,?,?,?,?,?,?,?,?,?)');
    ek.run('ses_isci', null, wt, 0.25, 100, 20, 5, 1000, 50, Date.now());
    ek.run('ses_baska', null, wt + '-baska', 9, 9000, 900, 90, 90000, 900, Date.now());
    db.close();
  }
  ok({ dispatchId: 'ctx_1', runId: 'run_1', taskId: 'task_1' });
}
if (komut === 'orchestration check') {
  if (ayar.zamanAsimi) hata('timeout', 'timed out waiting for messages');
  if (ayar.bitmez) ok({ messages: [] });
  ok({ messages: [{ id: 'msg_1', type: 'worker_done', payload: { taskId: 'task_1', dispatchId: 'ctx_1', outcome: ayar.sonuc || 'succeeded', filesModified: Object.keys(ayar.yaz || {}) } }] });
}
hata('unknown_command', komut);
`);
  return yol;
}
export const ayarla = (D, o) => writeFileSync(join(D, 'orca-ayar.json'), JSON.stringify(o));

// Story koşusu için geçici proje: PLAN (Kabul onayı zorunlu) + kapı (cikti.txt varsa yeşil) + sahte orca
import { KOK, commit, depo, gecici, git, kos, oku } from './yardim.mjs';
export const ORCA_KAPI = "// Senaryo 1\nimport fs from 'node:fs';\nif (!fs.existsSync('cikti.txt')) { console.log('kapı kırmızı: cikti.txt yok'); process.exit(1); }\n";
export const orcaPlan = ({ onay = true } = {}) => [
  'Yürütücü: opencode', 'Görev kod: opencode-go/m1, opencode-go/m2', 'Kabul onayı: zorunlu', '',
  'Kurallar (tüm adımlar için):', '- Kapı dosyalarına dokunma.', '',
  '## Epic 1 — A', '- [ ] 1. İş',
  '  - Kabul: Verilen boş klasör, olunca iş yapılır, beklenen cikti.txt oluşur',
  ...(onay ? ['  - Kabul onayı: evet'] : []),
  '  - Kapı: `node test/k.test.mjs`', ''].join('\n');
export function orcaProje(ayar = {}, { onay = true } = {}) {
  const T = gecici('mdk-orca-kos-'), R = join(T, 'proje');
  depo({ 'PLAN.md': orcaPlan({ onay }), 'test/k.test.mjs': ORCA_KAPI, 'a.txt': 'a\n' }, { R });
  const CP = commit(R, 'ilk');
  const ORCA = orcaSahte(T); ayarla(T, ayar);
  const env = { STUB_DIR: T, MDK_ORCA: ORCA, SURE: '20' };
  return {
    T, R, CP,
    kosu: () => kos(join(KOK, 'mdk-orca.mjs'), ['kos', '1'], { cwd: R, env }),
    cagrilar: () => oku(join(T, 'orca.log')).split('\n').filter(Boolean).map((s) => JSON.parse(s)),
    head: () => git(R, 'rev-parse', 'HEAD').stdout.trim(),
    temiz: () => git(R, 'status', '--porcelain').stdout === '',
    konu: () => git(R, 'log', '-1', '--format=%s').stdout.trim(),
    p: (f) => oku(join(R, f)),
  };
}
