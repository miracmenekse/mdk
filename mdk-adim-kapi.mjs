// mdk-adim: izinler ve otomatik kapı üretimi (mdk-adim.sh izin_kur + kapı üretimi bloğunun karşılığı).
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { modelListesi, olaylariTopla, planSatiri } from './mdk-ortak.mjs';
import { kapsamDenetle, senaryoIstemi, siraDenetle } from './mdk-senaryo.mjs';

// rehber modülü yoksa (donmuş kopyada yalnız dört dosya) rehber açık varsayılır
const rehberModul = await import('./mdk-rehber.mjs').catch(() => null);
const rehberAcikMi = (n) => (rehberModul && rehberModul.rehberAcik ? rehberModul.rehberAcik(n, process.env) : true);

const WIN = process.platform === 'win32';
const IC_DEGISKENLER = ['MDK_DONMUS', 'MDK_METRIK', 'MDK_DURUM', 'MDK_PLAN_DOKUNMA', 'MDK_KILIT'];

// iç değişkenler kapıya ve yürütücüye sızmasın (dış koşunun metrik/durum/kilit ayarı içteki testleri bozar)
export function temizOrtam(ek = {}) {
  const e = { ...process.env, ...ek };
  for (const k of IC_DEGISKENLER) delete e[k];
  return e;
}

// izinler: yasaklar yalnız kural metninde değil izinde de durur. kod: kapı dosyaları yazılamaz;
// kapi: yalnız eksik kapı dosyaları yazılabilir. Adımın kendi Kapı'sında geçen betik yasaklanmaz.
export function izinYapilandirmasi(tur, kapilar, eksik = [], sade = false) {
  const kapiMetni = kapilar.join(' ');
  const kabuk = { '*': 'allow', 'sudo *': 'deny', 'git push*': 'deny', 'git stash*': 'deny' };
  for (const b of ['test/hepsi.sh', 'test/hepsi.mjs', 'mdk-adim.test.sh', 'mdk-adim.test.mjs']) if (!kapiMetni.includes(b)) kabuk[`*${b}*`] = 'deny';
  const edit = tur === 'kapi' ? { '*': 'deny' } : { '*': 'allow', 'PLAN.md': 'deny', 'test/*': 'deny', 'kapi/*': 'deny', '*.test.*': 'deny' };
  if (tur === 'kapi') for (const f of eksik.filter(Boolean)) edit[f] = 'allow';
  const c = { permission: { edit, bash: kabuk, shell: kabuk, external_directory: 'deny' } }; // shell, external_directory: v2 adları
  if (sade === true || sade === '1') Object.assign(c, { compaction: { auto: true, prune: true }, tool_output: { max_lines: 300, max_bytes: 20000 }, experimental: { batch_tool: true } });
  return JSON.stringify(c);
}

// adımdaki .test.mjs/.test.sh ya da kapi/* dosyaları (kapi/derle.sh hariç), sıralı tekil
export function kapiDosyalari(kapilar) {
  const re = /([A-Za-z0-9_./-]+\.test\.(mjs|sh)|kapi\/[A-Za-z0-9_./-]+\.(sh|py|mjs|java))/g;
  const hepsi = new Set();
  for (const k of kapilar) for (const m of k.matchAll(re)) if (m[0] !== 'kapi/derle.sh') hepsi.add(m[0]);
  return [...hepsi].sort();
}

// kapiDosyalari'nın diskte olmayanları
export function eksikKapilar(kapilar, kok = '.') {
  return kapiDosyalari(kapilar).filter((f) => !existsSync(join(kok, f)));
}

// kapı ve regresyon komutları bash sözdizimindedir. POSIX'te bash; Windows'ta MDK_BASH ya da Git Bash'in
// varsayılan yolu (System32\bash.exe WSL başlatıcısıdır, kullanılmaz). Bulunamazsa açık hata (cmd'ye düşülmez).
export function bashYolu() {
  if (process.env.MDK_BASH) return process.env.MDK_BASH;
  if (!WIN) return 'bash';
  for (const p of [join(process.env.ProgramFiles || 'C:\\Program Files', 'Git', 'bin', 'bash.exe'), join(process.env.LOCALAPPDATA || '', 'Programs', 'Git', 'bin', 'bash.exe')]) if (existsSync(p)) return p;
  return null;
}
const bashVar = () => bashYolu() !== null;
export function kabukKos(komut, { env, cwd, cikti } = {}) {
  const b = bashYolu();
  // bash yoksa (Windows, Git Bash kurulu değil) cmd: yalnız `node …` / `&&` kapıları çalışır, bash sözdizimi çalışmaz
  const r = b
    ? spawnSync(b, ['-c', komut], { env, cwd, encoding: 'utf8', maxBuffer: 256 << 20 })
    : spawnSync(komut, { env, cwd, encoding: 'utf8', shell: true, maxBuffer: 256 << 20 });
  const metin = (r.stdout || '') + (r.stderr || '') + (r.error ? `${b || 'cmd'}: ${r.error.message}\n` : '') + (!b && r.status !== 0 ? 'not: bash bulunamadı, kapı cmd ile koştu (Git Bash kur ya da MDK_BASH ver)\n' : '');
  return { ok: r.status === 0, kod: r.status, metin, cikti };
}

// Kapı üretiminin bütün kontrolleri (tek kaynak): eksik dosya, sözdizimi, senaryo kapsamı/sırası ve kırmızılık.
// Döner: null (temiz) ya da { neden, ileti }. senaryoZorunlu değilse kapsam/sıra atlanır.
export function kapiDenetimi({ blok, kapilar, kok = '.', senaryoZorunlu = true, log } = {}) {
  const dosyalar = kapiDosyalari(kapilar);
  const eksik = dosyalar.filter((f) => !existsSync(join(kok, f)));
  if (eksik.length) return { neden: 'kapi_eksik', ileti: `kapı dosyası yok: ${eksik.join(', ')}` };
  for (const f of dosyalar) {
    if (f.endsWith('.mjs') && spawnSync(process.execPath, ['--check', join(kok, f)], { stdio: 'ignore' }).status !== 0)
      return { neden: 'kapi_sozdizimi', ileti: `kapı sözdizimi bozuk: ${f}` };
    if (f.endsWith('.sh') && bashVar() && spawnSync(bashYolu(), ['-n', join(kok, f)], { stdio: 'ignore' }).status !== 0)
      return { neden: 'kapi_sozdizimi', ileti: `kapı sözdizimi bozuk: ${f}` };
  }
  if (senaryoZorunlu) {
    const sd = kapsamDenetle(blok, kok);
    if (sd.gerekli && (sd.eksik.length || sd.fazla.length))
      return { neden: 'kapi_senaryo', ileti: `kapı senaryoları kapsamıyor (eksik: ${sd.eksik.join(', ') || 'yok'}; senaryo dışı: ${sd.fazla.join(', ') || 'yok'})` };
    for (const f of dosyalar) {
      const s = siraDenetle(readFileSync(join(kok, f), 'utf8'));
      if (s?.sorun) return { neden: 'kapi_senaryo', ileti: s.sorun };
    }
  }
  let kirmizi = false;
  for (const k of kapilar) {
    const s = kabukKos(k, { env: temizOrtam(), cwd: kok });
    if (log) log(s.metin);
    if (!s.ok) { kirmizi = true; break; }
  }
  if (!kirmizi) return { neden: 'kapi_yesil', ileti: 'kod yazılmadan geçiyor' };
  return null;
}

const git = (...a) => spawnSync('git', a, { encoding: 'utf8', maxBuffer: 256 << 20 });

// başarısız denemede istenen kapı dosyaları kalır; yalnız öteki dosyalar geri alınır
function digerleriniGeriAl(korunan) {
  git('reset', '-q');
  git('checkout', '--', '.');
  const a = ['clean', '-fdq'];
  for (const f of korunan) a.push('-e', f);
  git(...a);
}

// sonraki deneme istemine eklenecek ipucu (nedene göre)
function kapiIpucu(kneden, blok, eksik, dosyaVar) {
  const p = [];
  if (kneden === 'kapi_kapsam') p.push(`Yalnız şu dosyaya yaz: ${eksik.join(', ')}. Başka dosyaya dokunma.`);
  else if (kneden === 'kapi_eksik') p.push(`İstenen kapı dosyası yazılmadı: ${eksik.join(', ')}.`);
  else if (kneden === 'kapi_sozdizimi') p.push('Kapı dosyasının sözdizimi bozuk; düzelt.');
  else if (kneden === 'kapi_senaryo') {
    const sd = kapsamDenetle(blok);
    if (sd.eksik.length || sd.fazla.length) p.push(`Eksik senaryo numaraları: ${sd.eksik.join(', ') || 'yok'}; fazla: ${sd.fazla.join(', ') || 'yok'}.`);
    else {
      let sorun = null;
      for (const f of eksik)
        if (existsSync(f) && (sorun = siraDenetle(readFileSync(f, 'utf8'))?.sorun)) break;
      p.push(sorun ? `Kapı denetimi: ${sorun}. Bunu düzelt.` : 'Senaryo sırası ve mesaj kuralı: vakaları numara sırasıyla yaz; her assert/throw mesajı `Senaryo N:` ile başlasın.');
    }
  } else if (kneden === 'kapi_yesil') p.push('Kod yazılmadan geçti, davranışı sınamıyor; kapıyı davranışı çalıştıracak ve kırmızı olacak şekilde yaz.');
  else if (kneden === 'sure') p.push('Süre doldu ve istenen kapı dosyası yazılmadı; dosyayı yaz.');
  else p.push(`Kapı üretimi başarısız (${kneden}); düzelt.`);
  if (dosyaVar) p.push('Dosya duruyor, üzerinden düzelt.');
  return p.join('\n');
}

// otomatik kapı üretimi: eksik kapı dosyalarını Görev kapi: modellerine yazdırır. Başarıda yeni HEAD, yoksa null.
// ctx: {n, blok, kapilar, planMetni, kurallar, projeKural, cp, logd, calistir, yazDurum, yazMetrik, selfDir, sade, yazLog, deneme}
export async function kapiUret(ctx) {
  const { n, blok, kapilar, planMetni, kurallar, projeKural, logd, calistir, yazDurum, yazMetrik, selfDir } = ctx;
  const yazLog = ctx.yazLog || (() => {});
  let cp = ctx.cp;
  const eksik = eksikKapilar(kapilar);
  const modeller = (ctx.modeller && ctx.modeller.length) ? ctx.modeller : modelListesi(planSatiri(planMetni, 'Görev kapi') || '');
  if (!eksik.length) return cp;
  const eksikStr = eksik.join(' ');
  const denemeSayisi = ctx.deneme ?? 2;
  const kural = 'Testi bir kez koş. Adımın henüz yazılmamış davranışı yüzünden kırmızıysa (beklenen olay, alan ya da dosya yok) iş bitti: dur. Yalnız test kendi hatasıyla çöküyorsa (sözdizimi, import, kurulum) düzelt.';
  process.env.OPENCODE_CONFIG_CONTENT = izinYapilandirmasi('kapi', kapilar, eksik, ctx.sade);
  let kd = 0, sonuc = null;
  try {
    dis: for (const km of modeller) {
      let ipucu = '';
      for (let d = 0; d < denemeSayisi; d++) {
        kd++; yazDurum(km, kd, 'kapi_yaziliyor');
        const klog = join(logd, `kapi${n}-${Math.floor(Date.now() / 1000)}.jsonl`);
        const kistem = `${kurallar}

${ctx.rehber ? ctx.rehber + '\n\n' : ''}Görev: KAPI ÜRETME. Aşağıdaki adım için YALNIZCA şu eksik kapı test dosyasını yaz: ${eksikStr}. Üretim koduna dokunma.
Yazdığın test mevcut kodda KIRMIZI (çıkış != 0) olmalı, adımın 'Ne:' maddesi uygulandığında YEŞİL (çıkış 0) olmalı.
${kural}
Kapı metnindeki her iddiayı ayrı bir assert ile ve davranışı ÇALIŞTIRARAK doğrula (modülü içe aktar, süreci ya da sunucuyu başlat); yalnız kaynak dosyada metin arayan test zayıf kapıdır. Başarı, hata ve sınır durumunu kapsa.
${process.env.MDK_OZDENETIM === '0' ? '' : `Bitirmeden \`node ${join(selfDir, 'kapi-denetle.mjs')} --adim ${n}\` çalıştır; temiz demiyorsa söylediğini düzelt ve yeniden çalıştır.\n`}${ipucu ? ipucu + '\n' : ''}${ctx.graf || ''}${projeKural}
${ctx.senaryoZorunlu ? senaryoIstemi(blok) + '\n' : ''}Adım (PLAN.md adım ${n}; metnin tamamı burada):
${blok}`;
        const r = await calistir(km, `kapi-${n}`, kistem, klog, false);
        let kneden = r.neden || '';
        const hepsiVar = eksik.every((f) => existsSync(f));
        if (kneden === 'sure' && hepsiVar) kneden = ''; // süre dolsa da istenen dosya diskteyse değerlendir
        git('add', '-A');
        const diger = (git('diff', '--cached', '--name-only', cp).stdout || '').split('\n').filter((f) => f && !eksik.includes(f));
        if (!kneden) {
          if (!hepsiVar) kneden = 'kapi_eksik';            // istenen dosya yazılmadı
          else if (diger.length) kneden = 'kapi_kapsam';   // başka dosyaya dokundu
          else {
            // tek kaynak: eksik dosya, sözdizimi, senaryo kapsamı/sırası ve kapının kırmızılığı
            const d = kapiDenetimi({ blok, kapilar, kok: '.', senaryoZorunlu: Boolean(ctx.senaryoZorunlu), log: (m) => yazLog(`${klog}.kapi`, m) });
            if (d) kneden = d.neden;
          }
        }
        const o = olaylariTopla(klog);
        const simdi = Math.floor(Date.now() / 1000);
        // kapı üretimi de ölçülür; tur=kapi satırları model/adım istatistiğine girmez (panel ayrı sayar)
        yazMetrik({ tur: 'kapi', ts: simdi, adim: Number(n), yurutucu: r.yurm, model: km, gorev: 'kapi', deneme: kd, gecti: !kneden, sure_sn: simdi - r.t0, token: o.token, etkin: o.etkin, istek: o.istek, denetim: 2, ozdenetim: process.env.MDK_OZDENETIM === '0' ? 0 : 1, rehber: rehberAcikMi(n) ? 1 : 0, maliyet: o.maliyet, okunan_dosya: o.okunanDosya || 0, okunan_satir: o.okunanSatir || 0, neden: kneden || null });
        if (!kneden) {
          // zayıf kapı uyarısı (reddetmez): yalnız kaynak metni arayan test; planlayan görsün
          const denetle = join(selfDir, 'kapi-denetle.mjs');
          if (existsSync(denetle)) for (const tf of eksik) spawnSync(process.execPath, [denetle, '--dosya', tf], { stdio: ['ignore', 'inherit', 'ignore'] });
          if (git('diff', '--cached', '--quiet').status !== 0) {
            git('commit', '-qm', `adım ${n} kapısı: ${eksikStr} (${km})`);
            cp = git('rev-parse', 'HEAD').stdout.trim();
          }
          sonuc = cp; break dis;
        }
        console.log(`adım ${n}: kapı üretimi başarısız (${km}: ${kneden}${denemeSayisi > 1 ? `, deneme ${d + 1}/${denemeSayisi}` : ''})`);
        const sonDeneme = d === denemeSayisi - 1;
        // istenen kapı dosyası sonraki denemeye kalır; yalnız öteki dosyalar geri alınır
        const koru = ['kapi_kapsam', 'kapi_sozdizimi', 'kapi_senaryo', 'kapi_yesil', 'sure'].includes(kneden);
        if (!sonDeneme && koru) digerleriniGeriAl(eksik);
        else {
          for (const f of eksik) rmSync(f, { force: true });
          git('reset', '-q', '--hard', cp); git('clean', '-fdq');
        }
        if (!sonDeneme) ipucu = kapiIpucu(kneden, blok, eksik, hepsiVar);
      }
    }
  } finally {
    process.env.OPENCODE_CONFIG_CONTENT = izinYapilandirmasi('kod', kapilar, [], ctx.sade);
  }
  return sonuc;
}
