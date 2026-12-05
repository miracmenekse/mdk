// Orca temel işlemleri: hazır mı, worktree aç, işçi başlat, bitişi bekle; story'yi Orca'da koştur.
// Kullanım: node mdk-orca.mjs hazir            (hazırsa 0; değilse "Orca açık değil" + çıkış 4)
//           node mdk-orca.mjs kos <no> [plan]  (story'yi Orca işçisine yaptırır; kapı worktree'de koşar; yeşilse ana dala squash)
// Komut her çağrıda MDK_ORCA'dan okunur (.mjs ise node ile). Her çağrı --json; ok:false → hata nesnesi.
import { execFile, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, writeFileSync, rmSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { adimBlogu, agacKilidi, modelListesi, planSatiri } from './mdk-ortak.mjs';
import { kabukKos, temizOrtam } from './mdk-adim-kapi.mjs';
import { senaryoKapisi } from './mdk-senaryo.mjs';
import { opencodeDb, opencodeOturumu } from './mdk-tuketim.mjs';

const SELF = dirname(fileURLToPath(import.meta.url));
const yaz = (s) => writeSync(1, s + '\n');
const hataYaz = (s) => writeSync(2, s + '\n');
const oku = (y) => { try { return readFileSync(y, 'utf8'); } catch { return null; } };
const git = (cwd, ...a) => spawnSync('git', a, { cwd, encoding: 'utf8', maxBuffer: 256 << 20 });
// kurcalama: işçi kapı dosyasına ya da PLAN'a dokunamaz (mdk-rol ile aynı desen)
const KAPI_RE = /(^|\/)test\/|^kapi\/|\.test\.[a-z]+$|^PLAN\.md$/;

function komutCubugu() {
  const bin = process.env.MDK_ORCA || 'orca';
  return /\.m?js$/.test(bin) ? { cmd: process.execPath, on: [bin] } : { cmd: bin, on: [] };
}

// Tek Orca çağrısı; asla fırlatmaz. Dönüş: Orca'nın JSON zarfı ya da { ok:false, error }.
function orca(args, { zamanMs = 60000 } = {}) {
  const { cmd, on } = komutCubugu();
  return new Promise((coz) => {
    execFile(cmd, [...on, ...args, '--json'], { encoding: 'utf8', timeout: zamanMs, maxBuffer: 16 << 20 }, (hata, out, err) => {
      const metin = (out || '').trim();
      try {
        const veri = JSON.parse(metin);
        if (veri && typeof veri === 'object') return coz(veri);
      } catch { /* aşağıda hata nesnesi */ }
      const kod = hata && hata.killed ? 'timeout' : metin ? 'bad_output' : 'exec_failed';
      coz({ ok: false, error: { code: kod, message: (err || metin || (hata && hata.message) || 'Orca çıktısı JSON değil').slice(0, 500) } });
    });
  });
}

// Ölçüm: işçi koşusu bitince metrikler.jsonl'a yürütücü "orca" kaydı (mdk-kayit.mjs); ana dalı değiştirmez
// isci: işçinin worktree'si; opencode veritabanındaki bu worktree'nin oturumlarından token, maliyet ve oturum kimliği alınır
function olcumYaz(dizin, { n, model, gecti, sure, neden, isci }) {
  const a = [join(SELF, 'mdk-kayit.mjs'), String(n), '--yurutucu', 'orca', '--model', model, '--gecti', String(gecti), '--sure', String(sure), '--dizin', dizin];
  if (neden) a.push('--neden', neden);
  const t = isci ? opencodeOturumu(opencodeDb(), isci) : null;
  if (t) a.push('--token', String(t.token), '--maliyet', String(t.maliyet), '--oturum', t.oturumlar[0]);
  const r = spawnSync(process.execPath, a, { encoding: 'utf8' });
  if (r.status !== 0) hataYaz(`ölçüm kaydı yazılamadı: ${(r.stderr || '').trim()}`);
}

function hata(adim, r) {
  const e = new Error(`Orca ${adim} başarısız: ${r.error?.message || r.error?.code || 'bilinmeyen hata'}`);
  e.kod = r.error?.code;
  return e;
}

// Orca çalışıyor ve erişilebilir mi (yalnız status sorulur)
export async function orcaHazir() {
  const s = await orca(['status']);
  return s.ok === true && s.result?.runtime?.reachable === true;
}

// Depoyu kaydet (zaten kayıtlıysa sorun değil), sonra worktree aç → { yol, dal }
export async function worktreeAc({ depo, ad }) {
  const r = await orca(['repo', 'add', '--path', depo]);
  if (!r.ok && !/already/i.test(`${r.error?.code || ''} ${r.error?.message || ''}`)) throw hata('repo add', r);
  const w = await orca(['worktree', 'create', '--name', ad, '--repo', `path:${depo}`, '--setup', 'skip', '--no-parent']);
  if (!w.ok) throw hata('worktree create', w);
  return { yol: w.result.worktree.path, dal: w.result.worktree.branch || `t/${ad}` };
}

// Koordinatör terminali: Orca, orchestration komutunu gönderen terminali bilmek ister (yoksa no_active_sender_terminal).
// Depoda "mdk-koordinator" başlıklı bağlı terminal varsa o, yoksa yenisi açılır → handle
const gercek = (y) => { try { return realpathSync(y); } catch { return y; } };
export async function koordinator(depo) {
  const l = await orca(['terminal', 'list']);
  const var_ = (l.ok ? l.result?.terminals || [] : []).find((t) => t.title === 'mdk-koordinator' && t.connected !== false && gercek(t.worktreePath || '') === gercek(depo));
  if (var_) return var_.handle;
  const t = await orca(['terminal', 'create', '--worktree', `path:${depo}`, '--title', 'mdk-koordinator']);
  if (!t.ok) throw hata('terminal create', t);
  return t.result.terminal.handle;
}

// İşçiyi durdur (süre dolunca: Orca'da kota beklerken günlerce yeniden denemesin)
export async function isciDurdur({ dispatchId }) {
  const r = await orca(['orchestration', 'worker-stop', '--dispatch', dispatchId]);
  return r.ok === true;
}

// İşçiyi worktree'de başlat; spec geçici dosyadan iletilir. Effort bilerek verilmez.
export async function isciBaslat({ yol, ajan, model, spec, kimden }) {
  const dizin = mkdtempSync(join(tmpdir(), 'mdk-orca-spec-'));
  try {
    const dosya = join(dizin, 'spec.md');
    writeFileSync(dosya, spec, 'utf8');
    const r = await orca(['orchestration', 'worker-start', '--spec-file', dosya, '--worktree', `path:${yol}`, '--agent', ajan, '--model', model, ...(kimden ? ['--from', kimden] : [])]);
    if (!r.ok) throw hata('worker-start', r);
    return { dispatchId: r.result.dispatchId, runId: r.result.runId };
  } finally {
    rmSync(dizin, { recursive: true, force: true });
  }
}

// worker_done gelene kadar bekle. Bitmezse ya da zaman aşımında fırlatmaz: { bitti:false }
export async function bitisiBekle({ runId, zamanMs = 600000, terminal }) {
  const r = await orca(['orchestration', 'check', '--run', runId, '--wait', '--types', 'worker_done', '--timeout-ms', String(zamanMs), ...(terminal ? ['--terminal', terminal] : [])], { zamanMs: zamanMs + 30000 });
  if (!r.ok) return { bitti: false };
  const m = (r.result?.messages || []).find((x) => x.type === 'worker_done');
  if (!m) return { bitti: false };
  return { bitti: true, sonuc: m.payload?.outcome, dosyalar: m.payload?.filesModified || [] };
}

// PLAN başındaki "Kurallar" bloğu (boş satıra kadar); mdk-rol.mjs ile aynı çıkarım
function projeKurali(plan) {
  const c = []; let on = false;
  for (const l of plan.split(/\r?\n/)) { if (/^Kurallar/.test(l)) on = true; if (on && /^\s*$/.test(l)) break; if (on) c.push(l); }
  return c.join('\n').replace(/\n+$/, '');
}

// Story'yi Orca'da koştur. Dönüş: çıkış kodu. Ana dal yalnız kapı yeşilse değişir.
// Çıkış: 0 geçti · 1 kapı/kurcalama/değişiklik yok (worktree incelemeye bırakılır) · 2 argüman · 4 ön koşul/ortam · 5 onay bekliyor · 6 işçi bitmedi · 8 kilit
export async function kosCmd(N, planArg) {
  if (!/^\d+$/.test(N)) { hataYaz('adım no sayı olmalı'); return 2; }
  const PLAN = planArg || 'PLAN.md';
  const plan = oku(PLAN);
  if (plan === null) { yaz(`plan dosyası yok: ${PLAN}`); return 4; }
  const blok = adimBlogu(plan, Number(N)).replace(/\s+$/, '');
  if (!blok) { yaz(`adım ${N} bulunamadı`); return 4; }
  const ilkSatir = blok.split(/\r?\n/)[0];
  const baslik = ilkSatir.replace(/^- \[.\] [0-9]+\.\s*/, '');
  if (/^- \[x\]/.test(ilkSatir)) { yaz(`adım ${N} zaten bitmiş`); return 0; }
  const kapilar = [...blok.matchAll(/^\s*- Kapı: `([^`]+)/gm)].map((m) => m[1]);
  if (!kapilar.length) { yaz(`adım ${N} için Kapı yok`); return 4; }
  // zorunlu kabul onayı ve senaryo kapsamı: Orca çağrılmadan önce
  const sk = senaryoKapisi({ plan, blok, n: N });
  if (sk) { yaz(sk.ileti); return sk.kod; }
  // model: adımın Modelleri > Görev <tür>'ün ilki (tür varsayılan kod)
  const tur = (blok.match(/^\s*- Görev: (\S+)/m) || [])[1] || 'kod';
  const model = modelListesi((blok.match(/^\s*- Modeller: (.*)/m) || [])[1] || planSatiri(plan, `Görev ${tur}`) || '')[0];
  if (!model) { yaz(`Görev ${tur} için model yok`); return 4; }
  if (git(process.cwd(), 'rev-parse', '--git-dir').status !== 0) { yaz('git deposu değil'); return 4; }
  const AGAC = agacKilidi();
  if (!AGAC.ok) { yaz(`başka bir koşturucu bu çalışma kopyasında çalışıyor (pid ${AGAC.sahip}); bitmesini bekle`); return 8; }
  process.on('exit', () => AGAC.birak());
  if (git(process.cwd(), 'status', '--porcelain').stdout.trim()) { yaz('çalışma ağacı kirli; önce commit et'); return 4; }
  if (!(await orcaHazir())) { yaz('Orca açık değil; `orca serve` ile başlat'); return 4; }
  const ANA = process.cwd();
  const CP = git(ANA, 'rev-parse', 'HEAD').stdout.trim();

  const kurallar = (oku(join(SELF, 'yurutucu-kurallar.md')) || '').trim();
  const spec = `${kurallar}\n\nAşağıdaki adımı yap, yalnızca onu (PLAN.md adım ${N}; metnin tamamı burada). PLAN.md'yi açma.\n${projeKurali(plan)}\nAdım:\n${blok}\n`;
  let w, runId, dispatchId, kimden, t0 = 0;
  const olcum = (gecti, neden) => olcumYaz(ANA, { n: N, model, gecti, sure: Math.round((Date.now() - t0) / 100) / 10, neden, isci: w.yol });
  try {
    w = await worktreeAc({ depo: ANA, ad: `mdk-${N}-${Date.now()}` });
    kimden = await koordinator(ANA);
    t0 = Date.now();
    ({ runId, dispatchId } = await isciBaslat({ yol: w.yol, ajan: 'opencode', model, spec, kimden }));
  } catch (e) { yaz(e.message); return 4; }
  const sure = Number(process.env.SURE || 1800);
  const b = await bitisiBekle({ runId, zamanMs: sure * 1000, terminal: kimden });
  if (!b.bitti) { if (dispatchId) await isciDurdur({ dispatchId }); olcum(false, 'sure'); yaz(`işçi ${sure} sn içinde bitmedi (${model}); işçi durduruldu (model kotası dolmuş olabilir: Orca'da işçinin terminaline bak); worktree incelemeye bırakıldı: ${w.yol}`); return 6; }

  const wt = (...a) => git(w.yol, ...a);
  // işçi commit etmediyse değişiklik önce worktree'de commit edilir (kurcalama denetimi bunun üstünde)
  if (wt('status', '--porcelain').stdout.trim()) { wt('add', '-A'); wt('commit', '-qm', `isci: adım ${N} (${model})`); }
  const kurcalama = wt('diff', '--name-only', '--no-renames', CP, 'HEAD').stdout.split('\n').filter((f) => f && KAPI_RE.test(f));
  if (kurcalama.length) { olcum(false, 'kurcalama'); yaz(`kurcalama: işçi kapı dosyalarını ya da PLAN'ı değiştirmiş (${kurcalama.join(', ')}); ana dal değişmedi; worktree: ${w.yol}`); return 1; }
  if (!wt('diff', '--name-only', CP, 'HEAD').stdout.trim()) { olcum(false, 'eskale'); yaz(`işçi değişiklik üretmedi; ana dal değişmedi; worktree: ${w.yol}`); return 1; }

  // kapı worktree'de koşar; kırmızıysa ana dal değişmez
  for (const k of kapilar) {
    const s = kabukKos(k, { env: temizOrtam(), cwd: w.yol });
    if (!s.ok) {
      olcum(false, 'kapi');
      yaz(s.metin.replace(/\n+$/, '').split('\n').slice(-30).join('\n'));
      yaz(`adım ${N} worktree'de kırmızı (${model}); ana dal değişmedi; worktree incelemeye bırakıldı: ${w.yol}`);
      return 1;
    }
  }

  // yeşil: değişiklik ana dala squash, PLAN işaretlenir, tek commit
  const sq = git(ANA, 'merge', '--squash', w.dal);
  if (sq.status !== 0) { git(ANA, 'reset', '-q', '--merge'); yaz(`squash birleştirme başarısız; ana dal geri alındı: ${(sq.stderr || sq.stdout).trim()}; worktree: ${w.yol}`); return 1; }
  writeFileSync(PLAN, readFileSync(PLAN, 'utf8').replace(new RegExp(`^- \\[ \\] ${N}\\.`, 'gm'), `- [x] ${N}.`));
  git(ANA, 'add', '-A');
  const c = git(ANA, 'commit', '-qm', `adım ${N}: ${baslik} (orca/${model})`);
  if (c.status !== 0) { yaz(`commit başarısız: ${(c.stderr || c.stdout).trim()}; worktree: ${w.yol}`); return 4; }
  olcum(true, '');
  yaz(`adım ${N} geçti (orca/${model}); worktree: ${w.yol}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (process.argv[2] === 'hazir') {
    if (await orcaHazir()) process.exit(0);
    yaz('Orca açık değil; `orca serve` ile başlat');
    process.exit(4);
  }
  if (process.argv[2] === 'kos') {
    try {
      process.exit(await kosCmd(process.argv[3], process.argv[4]));
    } catch (e) {
      hataYaz(e.message);
      process.exit(4);
    }
  }
  yaz('Kullanım: node mdk-orca.mjs hazir | kos <no> [plan]');
  process.exit(1);
}
