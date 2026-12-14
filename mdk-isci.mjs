// mdk-isci.mjs: Story'yi ayrı worktree'de koşturur, geçince ana dala güvenle birleştirir.
// Kullanım: node mdk-isci.mjs <no> | node mdk-isci.mjs birlestir [<no>...]
// MDK_ISCI_BEKLET=1: geçen story birleştirilmez, "birleştirmeye hazır" kuyruğuna girer (mdk-paralel sırayla alır).
// Çıkış kodları: 0 alındı · 2/4/5/6/8 mdk-adim'den · 9 çakışma · 10 birleştirmeye hazır
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, symlinkSync, writeFileSync, writeSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { adimBlogu, komutHazirla, kilitAl, kilitBirak } from './mdk-ortak.mjs';
import { storyDosyalari } from './mdk-bagimsiz.mjs';
import { storySonucu } from './mdk-motor.mjs';
import { kosuKaydiYaz, kosuKaydiSil } from './mdk-uzlas.mjs';
import { regresyonKos } from './mdk-yuk.mjs';

const SELF = dirname(fileURLToPath(import.meta.url));
// git'in yok saydığı, worktree'ye ana kopyadan bağlanan dizinler: tek kaynak `.mdk/bagla.json` (dizi), yoksa bu varsayılan
const VARSAYILAN_BAGLAR = ['node_modules', 'uygulama/node_modules', 'graphify-out'];
const yaz = (s) => writeSync(1, s + '\n');
const hata = (s, kod) => { writeSync(2, s + '\n'); process.exit(kod); };
const uyu = (ms) => new Promise((coz) => setTimeout(coz, ms));
const oku = (y) => { try { return readFileSync(y, 'utf8'); } catch { return ''; } };
const git = (cwd, ...a) => spawnSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 256 << 20 });

const arg = process.argv[2];
const secilen = process.argv.slice(3);
if (!arg || (arg !== 'birlestir' && !/^\d+$/.test(arg)) || !secilen.every((x) => /^\d+$/.test(x)) || (arg !== 'birlestir' && secilen.length)) {
  hata('kullanım: node mdk-isci.mjs <no> | birlestir [<no>...]', 4);
}

const kok = git(process.cwd(), 'rev-parse', '--show-toplevel');
if (kok.status !== 0) hata('git deposu değil', 4);
const ANA = kok.stdout.trim();
const LOGD = join(ANA, '.mdk-log');
const WTD = join(LOGD, 'wt');
const BEKLEYEN_YOL = join(LOGD, 'birlesim-bekliyor.json');
const KILIT_DIZIN = process.env.MDK_KILIT || join(homedir(), '.cache', 'mdk');
const BAGLAR = (() => {
  try {
    const d = JSON.parse(readFileSync(join(ANA, '.mdk', 'bagla.json'), 'utf8'));
    if (Array.isArray(d) && d.every((x) => typeof x === 'string' && x && !x.includes('..'))) return d;
  } catch {}
  return VARSAYILAN_BAGLAR;
})();

function dislaHazirla() {
  const ortakGit = resolve(ANA, git(ANA, 'rev-parse', '--git-common-dir').stdout.trim());
  const ex = join(ortakGit, 'info', 'exclude');
  const mevcut = oku(ex).split(/\r?\n/);
  const eksik = [...BAGLAR.map((d) => `/${d}`), '/.mdk-log'].filter((d) => !mevcut.includes(d));
  if (eksik.length) {
    mkdirSync(dirname(ex), { recursive: true });
    writeFileSync(ex, oku(ex).replace(/\n?$/, '\n') + eksik.join('\n') + '\n');
  }
}

function baglariKur(wt) {
  for (const d of BAGLAR) {
    const kaynak = join(ANA, d), hedef = join(wt, d);
    if (existsSync(kaynak) && !existsSync(hedef)) {
      try { mkdirSync(dirname(hedef), { recursive: true }); symlinkSync(kaynak, hedef, 'junction'); } catch {}
    }
  }
}

function wtSil(wt) {
  if (existsSync(wt)) git(ANA, 'worktree', 'remove', '--force', wt);
  if (existsSync(wt)) rmSync(wt, { recursive: true, force: true });
  git(ANA, 'worktree', 'prune');
}

function bekleyenOku() {
  try { const d = JSON.parse(oku(BEKLEYEN_YOL)); return Array.isArray(d) ? d : []; } catch { return []; }
}

function bekleyenEkle(no, dal, engel = []) {
  const n = Number.isFinite(Number(no)) ? Number(no) : no;
  const liste = bekleyenOku().filter((r) => String(r?.no) !== String(no));
  liste.push({ no: n, dal, engel, ts: new Date().toISOString() });
  mkdirSync(LOGD, { recursive: true });
  writeFileSync(BEKLEYEN_YOL, JSON.stringify(liste, null, 2) + '\n');
}

function bekleyenCikar(no) {
  if (!existsSync(BEKLEYEN_YOL)) return;
  const liste = bekleyenOku().filter((r) => String(r?.no) !== String(no));
  writeFileSync(BEKLEYEN_YOL, JSON.stringify(liste, null, 2) + '\n');
}

async function birlestirKilidiAl() {
  mkdirSync(KILIT_DIZIN, { recursive: true });
  const bitis = Date.now() + 120_000;
  while (true) {
    const k = kilitAl(KILIT_DIZIN, 'birlestir');
    if (k) return k;
    if (Date.now() >= bitis) return null;
    await uyu(1000);
  }
}

function epicNoBul(plan, no) {
  const bas = new RegExp(`^- \\[[ x]\\] ${no}\\.`);
  let epic = null;
  for (const l of plan.split(/\r?\n/)) {
    const m = l.match(/^## Epic (\d+)/);
    if (m) epic = m[1];
    if (bas.test(l)) return epic;
  }
  return epic;
}

function anaKirliDurumu(anaHead, dal, no) {
  const stage = git(ANA, 'diff', '--cached', '--name-only', '-z').stdout.split('\0').filter(Boolean);
  const izlenen = git(ANA, 'diff', '--name-only', '-z').stdout.split('\0').filter(Boolean);
  const izlenmeyen = git(ANA, 'ls-files', '--others', '--exclude-standard', '-z').stdout.split('\0').filter(Boolean);
  const kirli = [...new Set([...stage, ...izlenen, ...izlenmeyen])];
  const dalDosyalari = git(ANA, 'log', '--no-renames', '--name-only', '--pretty=format:', '-z', `${anaHead}..${dal}`)
    .stdout.split('\0').filter(Boolean);
  const plan = oku(join(ANA, 'PLAN.md'));
  const epicNo = epicNoBul(plan, no);
  const sabit = ['PLAN.md', '.mdk/olaylar.jsonl', 'yapilacaklar.json', 'PLAN-gecmis.md'];
  const ustveri = (k) => sabit.includes(k) || (epicNo && (k === `epic/${epicNo}` || k.startsWith(`epic/${epicNo}/`)));
  const engel = kirli.filter((k) => ustveri(k) || dalDosyalari.some((f) => k === f || k.startsWith(f + '/') || f.startsWith(k + '/')));
  const ilgisiz = kirli.filter((k) => !engel.includes(k));
  return { engel, ilgisiz };
}

function stageSakla() {
  const ham = git(ANA, 'diff-index', '--cached', '-z', '--no-renames', 'HEAD').stdout.split('\0');
  const kayit = [];
  for (let i = 0; i + 1 < ham.length; i += 2) {
    const meta = ham[i];
    const yol = ham[i + 1];
    if (!meta || !yol) continue;
    const alan = meta.replace(/^:/, '').split(' ');
    const durum = (alan[4] || '').trim()[0];
    kayit.push({ yol, durum, mod: alan[1], sha: alan[3] });
  }
  if (kayit.length) git(ANA, 'reset', '-q', '--', ...kayit.map((k) => k.yol));
  return kayit;
}

function stageGeriYukle(kayit) {
  if (!kayit.length) return;
  const satirlar = kayit.map((k) => (
    k.durum === 'D'
      ? `0 ${'0'.repeat(40)}\t${k.yol}`
      : `${k.mod} ${k.sha}\t${k.yol}`
  ));
  spawnSync('git', ['update-index', '--index-info'], { cwd: ANA, input: satirlar.join('\n') + '\n', encoding: 'utf8' });
}

async function birlestirDeneme(no, dal) {
  const wt = join(WTD, `isci-${no}`);
  const kilit = await birlestirKilidiAl();
  if (!kilit) { wtSil(wt); return 8; }
  try {
    if (git(ANA, 'rev-parse', '-q', '--verify', dal).status !== 0) { wtSil(wt); return 4; }
    if (!existsSync(wt)) {
      git(ANA, 'worktree', 'prune');
      mkdirSync(WTD, { recursive: true });
      if (git(ANA, 'worktree', 'add', '-q', wt, dal).status !== 0) return 4;
      baglariKur(wt);
    }
    const anaHead = git(ANA, 'rev-parse', 'HEAD').stdout.trim();
    const taban = git(ANA, 'merge-base', anaHead, dal).stdout.trim();
    if (!taban || anaHead !== taban) {
      if (git(wt, 'rebase', anaHead).status !== 0) { git(wt, 'rebase', '--abort'); wtSil(wt); return 9; }
      const planYolu = existsSync(join(wt, 'PLAN.md')) ? join(wt, 'PLAN.md') : join(ANA, 'PLAN.md');
      const yollar = storyDosyalari(adimBlogu(oku(planYolu), no)).dosyalar.join(',');
      if (existsSync(join(wt, 'test', 'hepsi.mjs'))) {
        const r = regresyonKos({
          kok: wt,
          hepsi: join(wt, 'test', 'hepsi.mjs'),
          env: { ...process.env, HEPSI_HIZLI: '1', HEPSI_YOLLAR: yollar },
        });
        if (!r.ok) { wtSil(wt); return 4; }
      }
    }
    const { engel, ilgisiz } = anaKirliDurumu(anaHead, dal, no);
    if (engel.length) {
      bekleyenEkle(no, dal, engel);
      wtSil(wt);
      yaz(`adım ${no}: ana kopya meşgul, birleştirmeye hazır (${dal})`);
      yaz(`engel: ${engel.join(', ')} — commit et ya da geri al, sonra: node mdk-isci.mjs birlestir ${no}`);
      return 10;
    }
    const saklanan = stageSakla();
    try {
      const commits = git(ANA, 'rev-list', '--reverse', `${anaHead}..${dal}`).stdout.split('\n').filter(Boolean);
      if (commits.length) {
        if (git(ANA, 'cherry-pick', ...commits).status !== 0) { git(ANA, 'cherry-pick', '--abort'); wtSil(wt); return 9; }
      }
      // Olay + izdüşüm ([x], pano, Epic durumu) birleştirme kilidinin içinde, [x] commit'inde
      const m = await storySonucu(ANA, no, ['story_basladi', 'story_birlesti'], { sahne: true });
      if (m.hata) yaz(`UYARI: motor: ${m.hata}`);
      for (const satir of m.raporlar || []) yaz(satir);
      const sabit4 = ['PLAN.md', '.mdk/olaylar.jsonl', 'yapilacaklar.json', 'PLAN-gecmis.md'];
      const yollar = [...new Set([...sabit4, ...(m.yollar || [])])].filter(
        (y) => existsSync(join(ANA, y)) || git(ANA, 'ls-files', '--', y).stdout.trim() !== '',
      );
      if (yollar.length) {
        git(ANA, 'add', '--', ...yollar);
        if (git(ANA, 'diff', '--cached', '--quiet', '--', ...yollar).status !== 0) {
          git(ANA, 'commit', '-qm', `adım ${no}: [x] işaretlendi (paralel)`, '--', ...yollar);
        }
      }
      bekleyenCikar(no);
      wtSil(wt);
      yaz(`adım ${no}: ana dala alındı`);
      return 0;
    } finally {
      stageGeriYukle(saklanan);
      if (ilgisiz.length) yaz(`UYARI: ana kopyada ilgisiz commit edilmemiş iş var (${ilgisiz.join(', ')}), dokunulmadı`);
    }
  } finally {
    kilitBirak(kilit);
  }
}

if (arg === 'birlestir') {
  dislaHazirla();
  let sonKod = 0;
  // birlestir <no>...: yalnız verilenler, verilen sırayla (kuyrukta yoksa dalı mdk/<no>)
  const liste = secilen.length
    ? secilen.map((no) => bekleyenOku().find((k) => String(k.no) === no) || { no, dal: `mdk/${no}` })
    : bekleyenOku();
  for (const k of liste) {
    const no = String(k.no), dal = k.dal || `mdk/${no}`;
    const rc = await birlestirDeneme(no, dal);
    if (rc !== 0) { sonKod = sonKod || rc; if (rc === 8 || rc === 9) break; }
  }
  process.exit(sonKod);
}

// Kapı commit'i (354): kodcu devri, dalda üretilen kapıyı ana kopyada bulamazsa worktree'ye taşınır.
function kapiCommitiBul(dal, no) {
  if (git(ANA, 'rev-parse', '-q', '--verify', dal).status !== 0) return null;
  const c = git(ANA, 'log', `HEAD..${dal}`, '--format=%H', '--grep', `^adım ${no} kapısı:`);
  return c.status === 0 ? (c.stdout.split('\n').filter(Boolean)[0] || null) : null;
}

function kapiDosyasi(sha) {
  const c = git(ANA, 'log', '-1', '--format=%s', sha);
  if (c.status !== 0) return '';
  const m = c.stdout.trim().match(/^adım \d+ kapısı:\s*(.+)$/);
  return m ? m[1].trim() : '';
}

function kapiyiTasi(wt, sha) {
  const dosya = kapiDosyasi(sha);
  if (dosya && existsSync(join(ANA, dosya))) return;
  const c = git(wt, 'cherry-pick', sha);
  if (c.status !== 0) {
    git(wt, 'cherry-pick', '--abort');
    yaz(`UYARI: kapı commit'i uygulanamadı (${sha.slice(0, 8)}); koşu kapıyı yeniden üretir`);
  }
}

dislaHazirla();
mkdirSync(WTD, { recursive: true });
mkdirSync(join(LOGD, 'durum'), { recursive: true });
const wt = join(WTD, `isci-${arg}`), dal = `mdk/${arg}`;
const kapiSha = kapiCommitiBul(dal, arg);
wtSil(wt);
const ac = git(ANA, 'worktree', 'add', '-q', '-B', dal, wt, 'HEAD');
if (ac.status !== 0) hata(`worktree açılamadı: ${(ac.stderr || '').trim()}`, 4);
if (kapiSha) kapiyiTasi(wt, kapiSha);
baglariKur(wt);
if (process.env.MDK_ISCI_YALNIZ_HAZIRLA === '1') process.exit(0);

// koşu kaydı (333): aşama, pid, worktree, dal, nabız; bitince silinir (ölen sürecinkini mdk-uzlas toparlar)
kosuKaydiYaz(ANA, arg, { asama: 'kosu', pid: process.pid, worktree: wt, dal, baslangic: Date.now() });
const nabiz = setInterval(() => { try { kosuKaydiYaz(ANA, arg, {}); } catch {} }, 30_000);
nabiz.unref();
process.on('exit', () => { try { kosuKaydiSil(ANA, arg); } catch {} });

// MDK_ISCI_ROL=kodcu: story mdk-rol (kodcu) ile koşar (332: ana kopyadan yönlendirilen `mdk-rol kodcu N`)
const ROL = process.env.MDK_ISCI_ROL;
const betik = ROL ? join(SELF, 'mdk-rol.mjs') : (process.env.MDK_ADIM_BETIGI || join(SELF, 'mdk-adim.mjs'));
const env = { ...process.env, MDK_PLAN_DOKUNMA: '1', MDK_METRIK: join(ANA, 'metrikler.jsonl'), MDK_DURUM: join(LOGD, 'durum', `${arg}.json`) };
delete env.MDK_DONMUS;

const [kmt, kArgs] = komutHazirla(betik, ROL ? [ROL, arg] : [arg]);
// sızıntı denetimi: koşu sırasında ana kopyada beliren yeni/kirlenen yollar (worktree dışına yazan araç) bildirilir
const anaDurum = () => new Set(git(ANA, 'status', '--porcelain', '-uall').stdout.split('\n').filter(Boolean).map((l) => l.slice(3)));
const anaOnce = anaDurum();
const fd = openSync(join(LOGD, `isci-${arg}.log`), 'w');
let c;
try { c = spawn(kmt, kArgs, { cwd: wt, env, stdio: ['ignore', fd, fd] }); } finally { closeSync(fd); }
const rc = await new Promise((coz) => {
  c.on('error', () => coz(4));
  c.on('exit', (kod, sin) => coz(kod ?? (sin ? 128 : 4)));
});
const sizan = [...anaDurum()].filter((y) => !anaOnce.has(y) && !y.startsWith('.mdk-log/'));
if (sizan.length) yaz(`UYARI: koşu sırasında ana kopyada yeni değişiklik (worktree dışına yazılmış olabilir): ${sizan.join(', ')}`);
if (rc !== 0) { wtSil(wt); process.exit(rc); }
if (process.env.MDK_ISCI_BEKLET === '1') {
  bekleyenEkle(arg, dal);
  wtSil(wt);
  yaz(`adım ${arg}: geçti, birleştirmeye hazır (${dal})`);
  process.exit(0);
}
kosuKaydiYaz(ANA, arg, { asama: 'birlestirme' });
process.exit(await birlestirDeneme(arg, dal));
