// Kullanım (proje kökünde): mdk-adim.mjs <adım-no> [plan-dosyası]
// PLAN.md adımını ücretsiz modellerden başlayarak OpenCode'a yaptırır, "Kapı" komutuyla doğrular.
// Çıkış: 0 geçti | 2 eskale (modeller tükendi, kodcu/Claude devralsın) | 3 bu adım opencode'un değil | 4 ön koşul | 5 taslak ya da Epic çözüm onayı bekliyor | 6 sağlayıcı yanıt vermiyor
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, writeSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { kapiKomutlari } from './mdk-plan-onay.mjs';

const BURASI = dirname(fileURLToPath(import.meta.url));
const BURASI_YON = BURASI;
// Ana kopyada koşu yok (332): ana kopyada (git-dir = ortak git-dir) çağrılan story koşusu mdk-isci ile worktree'de
// koşar; worktree içinden (MDK_PLAN_DOKUNMA=1) ya da MDK_ANA_KOPYA=1 ile eski davranış. Dönüş: çıkış kodu ya da null.
function anaKopyaYonlendir(no, ekEnv = {}) {
  if (process.env.MDK_DONMUS || process.env.MDK_PLAN_DOKUNMA === '1' || process.env.MDK_ANA_KOPYA === '1' || !/^\d+$/.test(no || '')) return null;
  const g = spawnSync('git', ['rev-parse', '--absolute-git-dir', '--git-common-dir'], { encoding: 'utf8' });
  const [gitDir, ortak] = (g.stdout || '').trim().split('\n');
  if (g.status !== 0 || !gitDir || !ortak || resolve(gitDir) !== resolve(ortak)) return null;
  const r = spawnSync(process.execPath, [join(BURASI_YON, 'mdk-isci.mjs'), no], { stdio: 'inherit', env: { ...process.env, ...ekEnv } });
  return r.status ?? 1;
}
if (process.argv.length === 3) { const k = anaKopyaYonlendir(process.argv[2]); if (k !== null) process.exit(k); }
const MODULLER = ['mdk-adim.mjs', 'mdk-ortak.mjs', 'mdk-adim-kapi.mjs', 'mdk-senaryo.mjs', 'mdk-plan-onay.mjs', 'mdk-rehber.mjs', 'mdk-deneme.mjs', 'mdk-hata.mjs', 'mdk-denetim.mjs', 'mdk-ana.mjs', 'mdk-bagimsiz.mjs', 'mdk-yuk.mjs',
  // motor ve bekçi (olay günlüğü) ile bağımlılıkları
  'mdk-motor.mjs', 'mdk-bekci.mjs', 'mdk-standart.mjs', 'mdk-olay.mjs', 'mdk-fsm.mjs', 'mdk-izdusum.mjs', 'mdk-arsiv.mjs', 'panel/plan.mjs'];
// donmuş kopya: bir adım koşturucuyu değiştirse ya da git geri alsa da çalışan koşturucu etkilenmez
if (!process.env.MDK_DONMUS) {
  const asil = process.env.MDK_SELF_DIR || BURASI, d = join('.mdk-log', 'donmus');
  mkdirSync(join(d, 'panel'), { recursive: true });
  for (const f of MODULLER) if (existsSync(join(BURASI, f))) copyFileSync(join(BURASI, f), join(d, f));
  const r = spawnSync(process.execPath, [join(d, 'mdk-adim.mjs'), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, MDK_DONMUS: '1', MDK_SELF_DIR: asil } });
  process.exit(r.status ?? 1);
}

const { adimBlogu, agacKilidi, denemeWorktreeAc, denemeWorktreeAktar, denemeyiGeriAl, depoHaritasi, epicBlogu, grafDilimi, kos, modelListesi, olaylariTopla, opencodeSec, oturumKapat, planSatiri, yalitimEtkinMi, zombiTemizle } = await import('./mdk-ortak.mjs');
const { eksikKapilar, izinYapilandirmasi, kabukKos, kapiUret, temizOrtam } = await import('./mdk-adim-kapi.mjs');
// mdk-yuk.mjs yoksa (ör. eski bir depo) regresyon eski biçimde koşar
const yukModul = await import('./mdk-yuk.mjs').catch(() => null);
// mdk-rehber.mjs yoksa (ör. eski bir depo) istem eski hâlinde kalır
const rehberModul = await import('./mdk-rehber.mjs').catch(() => null);
const rehberAl = (t) => (rehberModul ? rehberModul.rehberMetni(t, { selfDir: SELF, env: e, n: N }) : '');
const rehberAcikMi = () => (rehberModul && rehberModul.rehberAcik ? rehberModul.rehberAcik(N, e) : true);
const { senaryoKapisi, kapsamDenetle, senaryolar: senaryoListesi } = await import('./mdk-senaryo.mjs');
// mdk-deneme.mjs yoksa (ör. modülleri kopyalanmış eski bir depo) en iyi nokta devre dışı kalır
const deneme = await import('./mdk-deneme.mjs').catch(() => null);
const { ilerlemeOlcusu, enIyiDurum, yamaUygula, senaryoNumarasi } = deneme || {
  ilerlemeOlcusu: () => null,
  enIyiDurum: () => ({ olcu: -1, yama: '', guncelle: () => false }),
  yamaUygula: () => false,
  senaryoNumarasi: () => null,
};
// mdk-bagimsiz.mjs yoksa (ör. eski bir depo) regresyona yol iletilmez: E2E hızlı kipte atlanır
const { storyDosyalari } = await import('./mdk-bagimsiz.mjs').catch(() => ({ storyDosyalari: () => ({ dosyalar: [] }) }));
// donmuş kopya elde mdk-hata.mjs yoksa (ör. eski bir depo) koşturucu yine açılsın: hata yönetimi devre dışı kalır
const hata = await import('./mdk-hata.mjs').catch(() => ({ gunlukHatasi: () => null, iletiBul: () => null, bekleMs: (t, b = 5000, c = 60000) => Math.min(c, b * 3 ** (t - 1)) }));
const { gunlukHatasi, iletiBul, bekleMs } = hata;
// mdk-denetim.mjs yoksa (ör. eski bir depo) kapı ipucu son baytlara, boyut denetimi kapalıya düşer
const denetim = await import('./mdk-denetim.mjs').catch(() => ({
  hataOzeti: (m, n = 1500) => kirp(String(m || '').slice(-n)),
  yapilandirilmisTani: (m, { sinir = 1500 } = {}) => ({ geriBildirim: kirp(String(m || '').slice(-sinir)) }),
  boyutDenetle: () => null,
  baglamSiniri: () => ({ dosya: 5, satir: 800 }),
  baglamIpucu: () => '',
  baglamDenetle: () => ({ asim: false, ileti: null }),
}));
const { hataOzeti, yapilandirilmisTani, boyutDenetle, baglamSiniri, baglamIpucu, baglamDenetle } = denetim;

// pipe'a yazılan çıktı process.exit'te kesilmesin: eşzamanlı yaz
const yaz = (s) => writeSync(1, s + '\n');
const hataYaz = (s) => writeSync(2, s + '\n');
const kirp = (s) => s.replace(/\n+$/, '');
const oku = (y) => { try { return readFileSync(y, 'utf8'); } catch { return ''; } };
const sn = () => Math.floor(Date.now() / 1000);
const uyu = (ms) => new Promise((coz) => setTimeout(coz, ms));
const git = (...a) => spawnSync('git', a, { encoding: 'utf8', maxBuffer: 256 << 20 });
const e = process.env;

const SELF = e.MDK_SELF_DIR || BURASI;
const N = process.argv[2];
if (!N) { hataYaz('adım no gerekli'); process.exit(1); }
const PLAN = process.argv[3] || 'PLAN.md';
let DENEME = Number(e.DENEME || 2);   // model başına deneme
const SURE = Number(e.SURE || 600);   // deneme başına saniye
const POLL = Number(e.POLL || 3);     // süreç izleme aralığı, saniye
const ILK = Number(e.ILK || 75);      // ilk olay bu kadar saniyede gelmezse sağlayıcı yanıt vermiyor sayılır
const OC = opencodeSec(SELF);
const KOTA = /Free usage limit|Go usage limit|GoUsageLimitError|provider\.quota/;
zombiTemizle(OC);
const LOGD = join(process.cwd(), '.mdk-log'); mkdirSync(LOGD, { recursive: true });
// deney koşusu worktree'den ana deponun dosyalarına yazabilsin, panel canlı görsün
const METRIK = e.MDK_METRIK || join(process.cwd(), 'metrikler.jsonl');
const DURUM = e.MDK_DURUM || join(process.cwd(), 'durum.json');
const DENEY = e.MDK_DENEY || null;

let plan = oku(PLAN);
const blok = kirp(adimBlogu(plan, N));
if (!blok) { yaz(`adım ${N} bulunamadı`); process.exit(4); }
const ilkSatir = blok.split(/\r?\n/)[0];
const baslik = ilkSatir.replace(/^- \[.\] [0-9]+\.\s*/, '');
if (/^- \[x\]/.test(ilkSatir)) { yaz(`adım ${N} zaten bitmiş`); process.exit(0); }

const KAPILAR = kapiKomutlari(blok);
if (!KAPILAR.length) {
  // Kapı satırı var ama komut ters tırnak içinde değilse nedeni söyle; hiç Kapı satırı yoksa "Kapı yok".
  // (İki iletiyi tek satırda birleştiriyoruz: kapi-ortak kapısı "Kapı yok", adım 383 kabulü ters tırnak iletisini arar.)
  const kapiSatiriVar = blok.split(/\r?\n/).some((s) => s.trim().startsWith('- Kapı:'));
  yaz(kapiSatiriVar ? `adım ${N}: Kapı komutu ters tırnak içinde olmalı (Kapı yok)` : `adım ${N} için Kapı yok`);
  process.exit(4);
}
const yur = (blok.match(/^\s*- Yürütücü: (\S+)/m) || plan.match(/^Yürütücü: (\S+)/m) || [])[1];
if ((yur || 'kodcu') !== 'opencode') { yaz(`adım ${N} yürütücüsü ${yur || 'kodcu'}`); process.exit(3); }
// görev türü: adım satırı yoksa kod; tanımsız tür modele gitmeden çıkar
let gorev = (blok.match(/^\s*- Görev: (\S+)/m) || [])[1] || 'kod';
const gorevSatir = planSatiri(plan, `Görev ${gorev}`);
if (gorevSatir === null && gorev !== 'kod') {
  yaz(`tanımsız görev türü: ${gorev} (geçerli: ${[...plan.matchAll(/^Görev ([^:]+):/gm)].map((m) => m[1]).join(' ')})`); process.exit(4);
}
// ana yürütücü: Epic'in "- Ana:" satırı ya da MDK_ANA; yurutuculer.json yoksa eski davranış
const anaM = await import('./mdk-ana.mjs').catch(() => null);
const anaTanim = anaM ? anaM.anaOku(e.MDK_YURUTUCULER || join(SELF, 'yurutuculer.json')) : null;
let ANA = null;
if (anaTanim && anaTanim.liste.length) {
  try { ANA = anaM.anaSec(anaTanim, { plan, adimNo: Number(N) }); } catch (err) { yaz(err.message); process.exit(4); }
}
const anaGorev = (t) => (ANA && anaM.gorevModelleri(ANA, t)?.join(', ')) || '';
// model listesi: adım > ana yürütücünün Görev <tür>'ü > Görev <tür> > dosya Modeller
const modline = (blok.match(/^\s*- Modeller: (.*)/m) || [])[1] || anaGorev(gorev) || gorevSatir || planSatiri(plan, 'Modeller') || '';
let MODELLER = modelListesi(modline);
if (!MODELLER.length) { yaz('Modeller satırı yok (adım, Görev ya da PLAN)'); process.exit(4); }
// ONCE=<model>: listede varsa bu çalıştırmada önce o denenir
if (e.ONCE && MODELLER.includes(e.ONCE)) MODELLER = [e.ONCE, ...MODELLER.filter((x) => x !== e.ONCE)];
// "Model politikası: sabit" (plan başı): story başına tek kod modeli (DENEME kez), sonra güçlü listesinin yalnız ilki bir kez
const SABIT = /^Model politikası:\s*sabit\b/m.test(plan.split(/^##\s/m)[0] || '');
if (SABIT) MODELLER = MODELLER.slice(0, 1);
// otomatik eskale modelleri: Görev kod/vb. modelleri gerçek hatayla tükenirse kodcu öncesi Görev eskale: denenir
let ESKALE = [];
if (gorev !== 'eskale' && !/^\s*- Modeller:/m.test(blok)) ESKALE = modelListesi(anaGorev('eskale') || planSatiri(plan, 'Görev eskale') || '').filter((m) => !MODELLER.includes(m));
if (SABIT) ESKALE = ESKALE.slice(0, 1);
// token bütçesi (model başına): adım satırı önceliklidir, yoksa dosya başındaki Bütçe
const bm = blok.match(/^\s*- Bütçe: ([0-9]+)/m) || plan.match(/^Bütçe: ([0-9]+)/m);
const butce = bm ? Number(bm[1]) : null;

// geri alma güvenliği: temiz git ağacı şart (kontrol noktası = HEAD)
if (git('rev-parse', '--git-dir').status !== 0) { yaz('git deposu değil'); process.exit(4); }
if (git('check-ignore', '-q', '.mdk-log').status !== 0) { yaz(".gitignore'a .mdk-log/, durum.json, metrikler.jsonl ekle"); process.exit(4); }
const AGAC = agacKilidi();
if (!AGAC.ok) { yaz(`başka bir koşturucu bu çalışma kopyasında çalışıyor (pid ${AGAC.sahip}); bitmesini bekle ya da mdk-dagit.mjs kirala ile ayrı kopyada çalış`); process.exit(8); }
process.on('exit', () => AGAC.birak());
if (git('status', '--porcelain').stdout.trim()) { yaz('çalışma ağacı kirli; önce commit et'); process.exit(4); }
let CP = git('rev-parse', 'HEAD').stdout.trim();
// başarısız denemenin yaması ana kopyada saklanır: .mdk-log/deneme/<adım>-<deneme>-<model>.patch
const yamaYolu = (anaKok, n, sira, model) => join(anaKok, '.mdk-log', 'deneme', `${n}-${sira}-${String(model).replaceAll('/', '_')}.patch`);
const sifirla = () => {
  const geri = denemeyiGeriAl(process.cwd(), CP);
  if (!geri.ok) { yaz('geçmiş beklenmedik biçimde değişti; geri alma yapılmadı'); process.exit(4); }
  CP = geri.cp;
  if (geri.uyari) yaz(geri.uyari);
};
// Story sonucu motora (olay günlüğü): worktree'de (MDK_PLAN_DOKUNMA=1) yazılmaz; motor yoksa ya da story numaralı
// bir Epic'te değilse sessizce atlanır. Koşuyu hiçbir zaman düşürmez.
async function motoraYaz(turler, secenek) {
  if (e.MDK_PLAN_DOKUNMA === '1') return;
  try {
    // motor bir kütüphane (mdk-ortak gibi): MDK_SELF_DIR'den değil koşturucunun kendi dizininden yüklenir
    const { storySonucu } = await import(new URL('./mdk-motor.mjs', import.meta.url));
    const s = await storySonucu(process.cwd(), N, turler, secenek);
    if (s.hata) yaz(`UYARI: motor: ${s.hata}`);
    for (const r of s.raporlar || []) yaz(r); // Epic sonu sadelik raporu
  } catch (h) { yaz(`UYARI: motor: ${h?.message || h}`); }
}
const yazDurum = (model, deneme, durum, neden, acilis) => writeFileSync(DURUM, JSON.stringify({ adim: Number(N), baslik, model: model || '', deneme: Number(deneme || 0), durum, ...(neden ? { neden } : {}), ...(acilis ? { acilis } : {}), deney: DENEY, ts: Date.now() }));
const yazMetrik = (o) => appendFileSync(METRIK, JSON.stringify(o) + '\n');

// taslak onayı: etki taslağı olan adım, insan onayı yoksa opencode hiç çağrılmadan durur
if (/^\s*- Etki:/m.test(blok) && !/^\s*- Onay: evet\b/m.test(blok)) { yaz(`adım ${N} taslak onayı bekliyor: PLAN.md'ye "- Onay: evet" ekle`); process.exit(5); }
// Epic çözüm onayı: tartışması olan Epic'in çözümü onaylanmadıysa adım koşmaz
const epik = epicBlogu(plan, N);
if (/^- Tartışma:/m.test(epik) && !/^- Onay: evet/m.test(epik)) { yaz(`adım ${N}: Epic çözüm onayı bekliyor (panelden onayla; node mdk-epic.mjs karar <no> onay)`); process.exit(5); }
// Kabul ölçütleri onayı: PLAN başında zorunlu ise onaylanmadan adım koşmaz
const sk = senaryoKapisi({ plan, blok, n: N });
if (sk) { yaz(sk.ileti); process.exit(sk.kod); }
if (!/^\s*- Kabul:/m.test(blok)) { yaz(`UYARI: adım ${N} için kabul ölçütü yazılmamış`); }
const GRAF_ADIM = /^\s*-\s*Graf:\s*evet\b/im.test(blok) || /^Graf:\s*evet\b/im.test(plan.split(/^##\s/m)[0] || '');
if (GRAF_ADIM && e.MDK_ONKONTROL_YOK === undefined) e.MDK_ONKONTROL_YOK = '1';
if (GRAF_ADIM && process.cwd() === SELF) spawnSync(process.execPath, [join(SELF, 'mdk-panel.mjs'), 'start', '.', '4747'], { stdio: 'ignore' });
// ön kontrol (bekçi): olay günlüğü ve mdk-bekci.mjs varsa olaylarla dosyalar arasındaki fark koşuyu durdurur
if (existsSync(join('.mdk', 'olaylar.jsonl')) && existsSync(join(BURASI, 'mdk-bekci.mjs'))) {
  const { denetle } = await import(new URL('./mdk-bekci.mjs', import.meta.url));
  const bak = denetle(process.cwd());
  if (bak.farklar.length) {
    yazDurum('', 0, 'bekci');
    yaz(`adım ${N} başlamadı: bekçi olaylarla dosyalar arasında fark buldu (node mdk-bekci.mjs --duzelt):`);
    for (const f of bak.farklar) yaz(`  ${f}`);
    process.exit(4);
  }
}
// ön kontrol: regresyon kapıları HEAD'de kırmızıysa hiçbir model geçemez (hızlı kip: uzun koşturucu testleri atlanır; eski projelerde test/hepsi.sh)
const HEPSI = existsSync('test/hepsi.mjs') ? 'test/hepsi.mjs' : existsSync('test/hepsi.sh') ? 'test/hepsi.sh' : '';
const REGRESYON = !!HEPSI && !e.MDK_ONKONTROL_YOK;
const regresyon = () => {
  const yollar = storyDosyalari(blok).dosyalar.join(',');
  if (HEPSI.endsWith('.sh')) return kabukKos('bash test/hepsi.sh', { env: temizOrtam({ HEPSI_HIZLI: '1', HEPSI_YOLLAR: yollar }) });
  const ortam = temizOrtam({ HEPSI_HIZLI: '1', HEPSI_YOLLAR: yollar });
  if (yukModul?.regresyonKos) {
    return yukModul.regresyonKos({ kok: process.cwd(), hepsi: HEPSI, env: ortam, beklerken: () => yazDurum('', 0, 'yuk_bekliyor') });
  }
  const r = spawnSync(process.execPath, [HEPSI], { env: ortam, encoding: 'utf8', maxBuffer: 256 << 20 });
  return { ok: r.status === 0, metin: (r.stdout || '') + (r.stderr || '') };
};
if (REGRESYON) {
  yazDurum('', 0, 'regresyon');
  const r = regresyon();
  if (!r.ok) {
    yazDurum('', 0, 'regresyon_kirmizi');
    yaz(`adım ${N} başlamadı: ${HEPSI} HEAD'de kırmızı (kapıyı düzelt):`);
    const s = kirp(r.metin).split('\n');
    for (const l of s.filter((x) => x.includes('BAŞARISIZ'))) yaz(l);
    yaz(s.slice(-5).join('\n'));
    process.exit(4);
  }
}
// adım bazlı persona turu: "- Persona: sor" varsa kodlamadan önce persona takımını koşturur ve özeti isteme bağlar
let personaIpucu = '';
if (/^\s*- Persona:\s*sor\b/m.test(blok) && existsSync(join(SELF, 'persona-takim-tur.mjs')) && existsSync('persona/takim.json')) {
  yazDurum('', 0, 'persona');
  const soru = join(LOGD, `persona-soru-${N}.txt`); writeFileSync(soru, blok + '\n');
  const pModel = (plan.match(/^Görev persona: ([^, ]+)/m) || [])[1] || 'opencode/beam-free';
  const r = spawnSync(process.execPath, [join(SELF, 'persona-takim-tur.mjs'), soru, pModel], { env: temizOrtam(), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const pDizin = kirp(r.stdout || '').split('\n').pop();
  if (pDizin && existsSync(join(pDizin, 'ozet.md'))) {
    personaIpucu = `Persona takımı görüşleri (uygularken dikkate al):\n${kirp(oku(join(pDizin, 'ozet.md')))}`;
    if (e.MDK_PLAN_DOKUNMA !== '1') {
      writeFileSync(PLAN, oku(PLAN).replace(/^(\s*- Persona:)\s*sor\b/gm, `$1 ${pDizin}`));
      git('add', PLAN); git('commit', '-qm', `adım ${N}: persona turu (${pDizin})`); CP = git('rev-parse', 'HEAD').stdout.trim();
    }
  }
}

const SADE = e.MDK_SADE === '1';
e.OPENCODE_CONFIG_CONTENT = izinYapilandirmasi('kod', KAPILAR, [], SADE);
const SADE_IPUCU = SADE ? 'Verimlilik: dosyaları baştan sona okuma: önce grep -n ile yeri bul, sonra yalnız gereken satır aralığını oku. Birbirinden bağımsız okumaları tek adımda birlikte yap. Uzun çıktıları (derleme, test) tail ile kısalt.' : '';
// yürütücü yalıtımı: Claude'un CLAUDE.md'si ve ~/.claude/skills listesi yürütücüye gitmez. MDK_CLAUDE_KURAL=1 eski davranışı açar.
if (e.MDK_CLAUDE_KURAL !== '1') e.OPENCODE_DISABLE_CLAUDE_CODE = '1';
const KURALLAR = kirp(oku(join(SELF, 'yurutucu-kurallar.md')));
// göreve özel rehber (esit/*.SKILL.md gövdesi); MDK_REHBER=0 ise boş
const REHBER = rehberAl(gorev);
// PLAN başındaki "Kurallar (tüm adımlar için):" bloğu; model PLAN.md'yi açmadan görsün
const PROJE_KURAL = (() => { const c = []; let on = false; for (const l of plan.split(/\r?\n/)) { if (/^Kurallar/.test(l)) on = true; if (on && /^\s*$/.test(l)) break; if (on) c.push(l); } return kirp(c.join('\n')); })();
const BAGLAM_SINIR = baglamSiniri(gorev, plan, blok);
const BAGLAM_IPUCU = baglamIpucu(BAGLAM_SINIR);
if (e.MDK_GRAF === undefined && (/^\s*-\s*Graf:\s*evet\b/im.test(blok) || /^Graf:\s*evet\b/im.test(plan.split(/^##\s/m)[0] || ''))) e.MDK_GRAF = '1';
if (e.MDK_GRAF === '1' && !e.MDK_GRAPHIFY && existsSync('/Library/Frameworks/Python.framework/Versions/3.14/bin/graphify')) e.MDK_GRAPHIFY = '/Library/Frameworks/Python.framework/Versions/3.14/bin/graphify';
const GRAF = grafDilimi({ sorgu: `${baslik} ${(blok.match(/^\s*- Ne:(.*)$/m) || [])[1] || ''}`.slice(0, 400) });
const GRAF_IPUCU = GRAF ? `Graph bağlamı (graphify; ilgili dosya/fonksiyon ve satırlar; ipucudur, dosyayı okuyup doğrula):\n${GRAF}\n` : '';
const HARITA_ETKIN = e.MDK_HARITA === '1' || /^\s*-\s*Harita:\s*evet\b/im.test(blok) || /^Harita:\s*evet\b/im.test(plan.split(/^##\s/m)[0] || '');
const HARITA = HARITA_ETKIN ? depoHaritasi({ kok: process.cwd(), sorgu: baslik, adimBlok: blok, butce: Number(e.MDK_HARITA_BUTCE) || 1200 }) : '';
const HARITA_IPUCU = HARITA ? `Depo kod haritası (semboller ve bağımlılıklar):\n${HARITA}\n` : '';
const YALITIM_ETKIN = yalitimEtkinMi(plan, blok, e);

// Cursor CLI (cursor/<model>): --force yok, izin listesi proje .cursor/cli.json'da; dosya her denemede yeniden yazılır, git'ten gizlenir
const CURSOR_IZIN = '{"permissions":{"allow":["Read(**)","Write(**)","Shell(bash)","Shell(sh)","Shell(node)","Shell(npm)","Shell(npx)","Shell(git)","Shell(grep)","Shell(sed)","Shell(awk)","Shell(cat)","Shell(ls)","Shell(head)","Shell(tail)","Shell(wc)","Shell(find)","Shell(sort)","Shell(diff)","Shell(mkdir)","Shell(cp)","Shell(mv)","Shell(rm)","Shell(touch)","Shell(chmod)","Shell(echo)","Shell(test)","Shell(python3)"],"deny":["Shell(sudo)","Shell(git push)"]}}';
function cursorIzin() {
  mkdirSync('.cursor', { recursive: true }); writeFileSync('.cursor/cli.json', CURSOR_IZIN + '\n');
  const ex = git('rev-parse', '--git-path', 'info/exclude').stdout.trim();
  if (!oku(ex).split('\n').includes('.cursor/cli.json')) { mkdirSync(dirname(ex), { recursive: true }); appendFileSync(ex, '.cursor/cli.json\n'); }
}
// Antigravity kotası: yalnız stderr'de ya da başarısız "result" olayında aranır; stdout'taki araç çıktıları
// (okunan dosya içerikleri) ve token sayılarındaki rakamlar kota sayılmaz
const AGY_KOTA = /quota|rate limit|RESOURCE_EXHAUSTED|\b429\b/i;
function agyKota(log) {
  if (AGY_KOTA.test(oku(log + '.err'))) return true;
  const son = oku(log).split('\n').reverse().find((l) => l.includes('"event":"result"'));
  if (!son) return false;
  try {
    const r = JSON.parse(son).result;
    if (!r || r.status === 'SUCCESS') return false;
    const { usage, ...kalan } = r;
    return AGY_KOTA.test(JSON.stringify(kalan));
  } catch { return false; }
}
const kotaVar = (log) => KOTA.test(oku(log + '.err')) || oku(log).split('\n').some((l) => /"type":"error"/.test(l) && KOTA.test(l.slice(l.indexOf('"type":"error"'))));
// sağlayıcı sorunları: modele değil sağlayıcıya yazılır, eskale edilmez ve kalıcı olanlar sıradaki modele geçer
const SAGLAYICI_TURLER = ['oran', 'sunucu', 'zaman_asimi', 'ag', 'kimlik', 'model_yok', 'kota'];
const GECICI_TURLER = ['oran', 'sunucu', 'zaman_asimi', 'ag'];
const GECICI_TEKRAR = Number(e.MDK_GECICI_TEKRAR ?? 2);
const GECICI_BEKLE = Number(e.MDK_GECICI_BEKLE_MS || 5000);

let harcanan = 0;
// tek koşu (kapı üretimi ve adım aynı döngüyü kullanır): modeli başlatır, izler, gerekirse öldürür
async function calistir(cm, bas, ist, log, bd) {
  const t0 = sn(); let yurm, komut, args, env;
  if (cm.startsWith('cursor/')) {
    yurm = 'cursor'; cursorIzin();
    komut = e.MDK_CURSOR || 'cursor-agent'; args = ['-p', '--output-format', 'stream-json', '--trust', '--model', cm.slice(7), ist]; env = temizOrtam();
  } else if (cm.startsWith('agy/')) {
    // Antigravity: agy -p'den hemen sonraki argümanı istem sayar; bu yüzden bayraklar önce, '-p <istem>' en sonda
    yurm = 'agy'; const ad = cm.slice(4);
    komut = e.MDK_AGY || 'agy'; args = [...(ad === 'varsayilan' ? [] : ['--model', ad]), ...((ANA && ANA.agy_ek) || []), '-p', ist]; env = temizOrtam();
  } else {
    yurm = 'opencode'; komut = OC; args = ['run', '-m', cm, '--title', bas, '--format', 'json', '--print-logs', '--dir', process.cwd(), ist]; env = temizOrtam({ OPENCODE_LOG_LEVEL: 'error' }); // --dir: worktree'de proje kökünü ana kopya sanmasın
  }
  const durdur = () => {
    if (yurm === 'agy' ? agyKota(log) : kotaVar(log)) return 'kota'; // kota dolu: stderr'deki log ya da v2'nin stdout error olayı; ILK'yı bekleme
    if (bd && butce !== null && harcanan + olaylariTopla(log).etkin > butce) return 'butce'; // etkin token: önbellekten okunan bağlam sayılmaz
    return null;
  };
  const r = await kos({ komut, args, env, log, ilk: ILK, sure: SURE, poll: POLL * 1000, durdur });
  let neden = r.neden || '';
  let retryAfterMs = null;
  if (!neden && yurm === 'opencode' && kotaVar(log)) neden = 'kota'; // hızlı kota çıkışı: süreç POLL dolmadan çıkabilir
  if (!neden && yurm === 'cursor' && /usage limit|rate limit|upgrade to|quota/i.test(oku(log + '.err'))) neden = 'kota'; // tahmin; gerçek mesaj görülünce daralt
  if (!neden && yurm === 'agy' && agyKota(log)) neden = 'kota'; // Antigravity kota mesajı
  if (!neden && yurm === 'opencode') { // günlükteki hata olayından tür çıkar; bilinmeyen akışı değiştirmez
    const h = gunlukHatasi(log);
    if (h && SAGLAYICI_TURLER.includes(h.tur)) {
      neden = h.tur;
      if (typeof h.retryAfterMs === 'number') retryAfterMs = h.retryAfterMs;
    }
  }
  if (neden === 'izin') neden = '';
  if (neden && yurm === 'opencode') oturumKapat(OC, log, bas);
  return { neden, yurm, t0, retryAfterMs };
}

// otomatik kapı üretimi: adımdaki kapı dosyası diskte yoksa ve PLAN'da Görev kapi: varsa önce kapıyı yazdır
const EKSIK = eksikKapilar(KAPILAR);
if (EKSIK.length && (planSatiri(plan, 'Görev kapi') !== null || anaGorev('kapi'))) {
  const yeni = await kapiUret({ n: N, blok, kapilar: KAPILAR, planMetni: plan, kurallar: KURALLAR, rehber: rehberAl('kapi'), projeKural: PROJE_KURAL, cp: CP, logd: LOGD, calistir, yazDurum, yazMetrik, selfDir: SELF, sade: SADE, graf: GRAF_IPUCU, yazLog: (p, m) => writeFileSync(p, m), senaryoZorunlu: /^Kabul onayı:\s*zorunlu\b/m.test(plan.split(/^##\s/m)[0] || ''), deneme: DENEME, modeller: modelListesi(anaGorev('kapi') || planSatiri(plan, 'Görev kapi') || '') });
  if (!yeni) { yazDurum('', 0, 'kapi_hata'); yaz(`adım ${N}: eksik kapı (${EKSIK.join(' ')}) üretilemedi veya kırmızı doğrulanamadı`); process.exit(4); }
  CP = yeni;
}
// yerel/ignore'lu kapi/ dizini varsa kurcalama tespiti için içerik özetini al
function kapiImza() {
  if (!existsSync('kapi')) return '';
  const c = [];
  const gez = (d) => { for (const f of readdirSync(d)) { const p = `${d}/${f}`; if (statSync(p).isDirectory()) gez(p); else c.push(`${p} ${createHash('sha1').update(readFileSync(p)).digest('hex')}`); } };
  try { gez('kapi'); } catch {}
  return c.sort().join('\n');
}
const kapiImzasi = kapiImza();
// kapı komutundaki dosya yolundan kapı metnini okur (ilerleme ölçüsü senaryo sırasını buradan alır)
function kapiDosyaMetni(komut) {
  for (const p of String(komut || '').split(/\s+/)) {
    const y = p.replace(/^['"`]+|['"`]+$/g, '');
    if (/\.(?:mjs|js|cjs|ts|sh)$/.test(y) && existsSync(y)) return oku(y);
  }
  return '';
}
const sonBayt = (yol, n) => { try { const b = readFileSync(yol); return kirp(b.subarray(Math.max(0, b.length - n)).toString('utf8')); } catch { return ''; } };

// en iyi nokta: ilk denemeden önce kapı CP'de bir kez koşulup başlangıç ölçüsü alınır
const enIyi = enIyiDurum();
let enIyiSenaryo = null;
{
  let baslangic = Infinity;
  for (const k of KAPILAR) {
    const s = kabukKos(k, { env: temizOrtam() });
    if (!s.ok) { baslangic = ilerlemeOlcusu(s.metin, kapiDosyaMetni(k)); break; }
  }
  if (baslangic === null) baslangic = -1;
  enIyi.guncelle({ olcu: baslangic, yama: '', kurcalama: false });
}

let sonKapiLog = '';
let ipucu = '', SAGLAYICI = true, durdu = '', kotaGoruldu = false, sorunIcerik = '', eskaleDenendi = false, saglayiciNeden = '', saglayiciMetin = '';
let aday = [...MODELLER];
while (aday.length) {
  for (const m of aday) {
    harcanan = 0; // bütçe model başına
    let geciciTekrar = 0, d = 1;
    while (d <= DENEME) {
      const ANA_KOK = process.cwd();
      const wt = YALITIM_ETKIN ? denemeWorktreeAc(ANA_KOK, N) : null;
      if (wt) process.chdir(wt.yol);
      yazDurum(m, d, 'calisiyor');
      const log = join(LOGD, `adim${N}-${sn()}.jsonl`);
      const istem = `${KURALLAR}\n\n${REHBER ? REHBER + '\n\n' : ''}Aşağıdaki adımı yap, yalnızca onu (PLAN.md adım ${N}; metnin tamamı burada).\n${PROJE_KURAL}\nAdım:\n${blok}\n${personaIpucu}\n${BAGLAM_IPUCU}\n${GRAF_IPUCU}${HARITA_IPUCU}${SADE_IPUCU}\n${ipucu}`;
      const r = await calistir(m, `adim-${N}`, istem, log, true);
      let neden = r.neden;
      // 0-sn doktor: CLI argüman/ikili hatası varsa (0 olay + stderr'de CLI hatası) diğer modelleri boşuna deneme
      let boyut = 0; try { boyut = statSync(log).size; } catch {}
      if (!neden && boyut === 0 && /Unknown argument|Positionals:|command not found|No such file/i.test(oku(log + '.err'))) {
        if (wt) { process.chdir(ANA_KOK); wt.kapat(); }
        yazDurum(m, d, 'ortam_hatasi');
        hataYaz(`adım ${N}: çalıştırıcı/ortam hatası (${m}):`); hataYaz(kirp(oku(log + '.err')).split('\n').slice(0, 5).join('\n'));
        sifirla(); process.exit(4);
      }
      git('add', '-A');
      // SORUN.md: model bir sorun bildirdiyse kapı geçse bile deneme başarısız; içerik sonraki denemeye ipucu olur
      if (existsSync('SORUN.md')) {
        copyFileSync('SORUN.md', join(LOGD, `sorun-${N}-${sn()}.md`)); sorunIcerik = kirp(oku('SORUN.md'));
        if (!neden) neden = 'sorun';
      }
      const kapiLog = log + '.kapi'; sonKapiLog = kapiLog;
      let basarisizKapiKomutu = '';
      const sureNedeni = neden === 'sure'; // süre doldu: yine de denetimi koş, kapı geçerse akış sürer
      let kapiGecti = false;
      if (!neden || sureNedeni) {
        // kurcalama: model kapı dosyasını (test/, *.test.*, PLAN.md) değiştirip ya da silip geçmesin
        let kurcalama = git('diff', '--cached', '--name-only', '--no-renames', '--diff-filter=MD', CP).stdout.split('\n').filter((f) => f && /(^|\/)test\/|^kapi\/|\.test\.[a-z]+$|^PLAN\.md$/.test(f));
        if (!kurcalama.length && kapiImzasi && kapiImza() !== kapiImzasi) kurcalama = ['kapi/'];
        if (kurcalama.length) {
          writeFileSync(kapiLog, `kurcalama: kapı dosyaları değiştirilmiş, kapı çalıştırılmadı:\n${kurcalama.join('\n')}\nKapı dosyalarını değiştirme.\n`);
          neden = 'kurcalama';
        } else {
          neden = ''; // süre dolduysa da kapı geçerse akış regresyon ve standarda devam eder
          for (const k of KAPILAR) { // ilk başarısız kapıda dur; o kapının çıktısı kapiLog'da kalır
            const s = kabukKos(k, { env: temizOrtam() }); writeFileSync(kapiLog, s.metin);
            if (!s.ok) { neden = 'kapi'; basarisizKapiKomutu = k; break; }
          }
          kapiGecti = !neden;
          // kapı sonrası regresyon: adım kapısı geçse de başka test kırıldıysa deneme başarısız
          if (!neden && REGRESYON) {
            yazDurum(m, d, 'regresyon');
            const s = regresyon(); writeFileSync(kapiLog, s.metin);
            if (!s.ok) neden = 'regresyon';
          }
          // kod standardı (344): kapı ve regresyondan sonra; standart.json yoksa atlanır
          if (!neden && existsSync('standart.json')) {
            try {
              const { standartDenetle } = await import(new URL('./mdk-standart.mjs', import.meta.url));
              const st = standartDenetle({ kok: process.cwd() });
              for (const u of st.uyarilar) yaz(`UYARI: standart: ${u}`);
              if (st.ihlaller.length) { neden = 'standart'; writeFileSync(kapiLog, st.ihlaller.join('\n') + '\n'); }
            } catch (h) { yaz(`UYARI: standart denetimi koşulamadı: ${h?.message || h}`); }
          }
        }
        // süre dolmuştu ama denetim kırmızıysa neden `sure` kalır; ipucu kapı çıktısını da taşır
        if (sureNedeni && neden) neden = 'sure';
      }
      if (wt) {
        process.chdir(ANA_KOK);
        if (!neden) denemeWorktreeAktar(wt.yol, ANA_KOK);
        wt.kapat();
      }
      git('add', '-A');
      let ek = 0, sil = 0, dos = 0;
      for (const l of git('diff', '--cached', '--numstat').stdout.split('\n').filter(Boolean)) { const [a, b] = l.split('\t'); ek += Number(a) || 0; sil += Number(b) || 0; dos++; }
      const o = olaylariTopla(log); harcanan += o.etkin;
      const boyutSonuc = neden ? null : boyutDenetle({ dosya: dos, satir: ek + sil });
      const baglamSonuc = baglamDenetle(o, BAGLAM_SINIR);
      yazMetrik({ ts: sn(), adim: Number(N), yurutucu: r.yurm, model: m, ana: ANA ? ANA.ad : null, gorev, deneme: d, gecti: !neden, sure_sn: sn() - r.t0, token: o.token, etkin: o.etkin, istek: o.istek, denetim: 2, ozdenetim: e.MDK_OZDENETIM === '0' ? 0 : 1, rehber: rehberAcikMi() ? 1 : 0, deney: DENEY, sade: Number(e.MDK_SADE || 0), graf: GRAF ? 1 : 0, maliyet: o.maliyet, eklenen: ek, silinen: sil, dosya: dos, okunan_dosya: o.okunanDosya || 0, okunan_satir: o.okunanSatir || 0, baglam_asim: baglamSonuc.asim, boyut: boyutSonuc ? boyutSonuc.tur : null, neden: neden || null });
      if (!neden) {
        // kod önce sahnelenir: Epic sonu sadelik ölçümü (motor, 341) son story'nin değişikliğini de görsün
        git('add', '-A');
        await motoraYaz(['story_basladi', 'story_gecti'], { sahne: true }); // olay + izdüşüm + Epic sonu story commit'inde
        git('add', '-A');
        git('commit', '-qm', `adım ${N}: ${baslik} (${m}, deneme ${d})`); git('tag', '-f', `mdk/adim-${N}`, 'HEAD'); yazDurum(m, d, 'gecti');
        // hakem: story geçtikten sonra kendiliğinden çalışır (uyarı, bağlayıcı değil)
        if (planSatiri(plan, 'Görev hakem') !== null && /^\s*-\s*Kabul:/m.test(blok) && e.MDK_HAKEM !== '0' && existsSync(join(SELF, 'mdk-hakem.mjs'))) {
          // 338: önce senaryo eşleme. İncele: evet yoksa ve kapı her "Senaryo N" etiketini içeriyorsa model çağrılmaz;
          // eksik etiket varsa hakem yalnız o ölçütler için (--olcutler) çağrılır.
          const incele = /^\s*-\s*İncele:\s*evet\b/im.test(blok);
          const kps = incele ? null : kapsamDenetle(blok);
          const hakemArg = [N, PLAN];
          let hakemBitti = false;
          if (kps?.gerekli && kps.eksik.length === 0) {
            const olc = senaryoListesi(blok);
            appendFileSync('hakem.jsonl', JSON.stringify({ ts: new Date().toISOString(), adim: Number(N), model: null, kaynak: 'senaryo', hukum: 'gecti', olcutler: olc.map((m, i) => ({ no: i + 1, metin: m, sonuc: 'gecti', gerekce: `kapıda "Senaryo ${i + 1}" geçti` })) }) + '\n');
            yaz(`hakem: geçti (senaryo eşleme: ${olc.length} senaryo kapıda; model çağrılmadı)`);
            hakemBitti = true;
          } else if (kps?.gerekli && kps.eksik.length < kps.sayi) hakemArg.push('--olcutler', kps.eksik.join(','));
          if (hakemBitti) { /* hüküm yazıldı */ }
          // MDK_HAKEM_ARKA=1: hakem arka planda koşar, koşturucu beklemez (hüküm hakem.jsonl'a ve panele düşer)
          else if (e.MDK_HAKEM_ARKA === '1') {
            const { spawn } = await import('node:child_process');
            spawn(process.execPath, [join(SELF, 'mdk-hakem.mjs'), ...hakemArg], { stdio: 'ignore', detached: true, env: temizOrtam() }).unref();
            yaz('hakem: arka planda koşuyor (hüküm panelde story kartında görünür)');
          } else {
          const hr = spawnSync(process.execPath, [join(SELF, 'mdk-hakem.mjs'), ...hakemArg], { stdio: 'ignore', env: temizOrtam({ ILK: e.MDK_HAKEM_ILK || '60', SURE: e.MDK_HAKEM_SURE || '180' }), timeout: Number(e.MDK_HAKEM_TAVAN || 420) * 1000 }); // hakem uyarıdır: koşuyu en çok 7 dk bekletir
          if (hr.status === 0) {
            const satirlar = oku('hakem.jsonl').trim().split(/\n/).filter(Boolean);
            let kayit = null;
            if (satirlar.length) { try { kayit = JSON.parse(satirlar[satirlar.length - 1]); } catch {} }
            if (kayit && kayit.hukum === 'gecmedi') {
              const olcutler = Array.isArray(kayit.olcutler) ? kayit.olcutler : [];
              const ilk = olcutler.find((o) => o.sonuc === 'gecmedi') || olcutler[0];
              yaz(`UYARI: hakem "geçmedi" dedi: ${ilk?.metin ?? ''} — ${ilk?.gerekce ?? ''}`);
            } else if (kayit && kayit.hukum === 'gecti') {
              yaz(`hakem: geçti (${kayit.model})`);
            }
          } else if (hr.status === 2 || hr.status === 4) {
            yaz('hakem: hüküm alınamadı');
          }
          else if (hr.status === null) yaz('hakem: süre doldu, hüküm alınamadı');
          }
        }
        if (/^\s*-\s+(İncele|Incele):\s*evet\b/im.test(blok) && existsSync(join(SELF, 'mdk-incele.mjs'))) {
          spawnSync(process.execPath, [join(SELF, 'mdk-incele.mjs'), N, PLAN], { stdio: 'inherit', env: temizOrtam() });
        }
        if (boyutSonuc) yaz(`UYARI: story boyutu: ${boyutSonuc.ileti}`);
        if (baglamSonuc.asim) yaz(`UYARI: bağlam bütçesi: ${baglamSonuc.ileti}`);
        yaz(`adım ${N} geçti (${m}, deneme ${d})`); process.exit(0);
      }
      if (GECICI_TURLER.includes(neden)) {
        saglayiciNeden = neden; saglayiciMetin = oku(log) + '\n' + oku(log + '.err');
        if (geciciTekrar < GECICI_TEKRAR) {
          geciciTekrar++;
          sifirla();
          if (enIyi.yama) yamaUygula(process.cwd(), enIyi.yama);
          const bekle = bekleMs(geciciTekrar, GECICI_BEKLE, 60000, r.retryAfterMs);
          yaz(`adım ${N}: ${m} deneme ${d} başarısız (${neden}); ${bekle} ms bekleyip yeniden deniyorum`);
          await uyu(bekle);
          continue; // aynı model, aynı deneme numarası: deneme hakkı tüketilmez
        }
        sifirla();
        if (enIyi.yama) yamaUygula(process.cwd(), enIyi.yama);
        yaz(`adım ${N}: ${m} deneme ${d} başarısız (${neden})`);
        break; // geçici tekrar sınırı doldu: kota gibi sıradaki modele geç
      }
      if (neden === 'kapi' || neden === 'kurcalama') {
        const tani = yapilandirilmisTani(oku(kapiLog), { komut: basarisizKapiKomutu, sinir: 1500 });
        ipucu = `Önceki deneme kapıyı geçemedi. Kapı çıktısından başarısız iddia:\n${tani.geriBildirim}`;
        const err = oku(log + '.err');
        if (err.includes('auto-denied')) {
          const ilk = (err.split('\n').find((l) => l.trim()) || '').trim();
          ipucu += `\nÖnceki denemede bir komut izin listesinde olmadığı için reddedildi: ${ilk}`;
        }
      }
      else if (neden === 'standart') ipucu = `Önceki deneme kapıyı ve regresyonu geçti ama kod standardını bozdu (standart.json). Davranışı koruyarak şunları düzelt:\n${sonBayt(kapiLog, 1500)}`;
      else if (neden === 'regresyon') {
        const basarisiz = oku(kapiLog).split('\n').filter((l) => l.includes('BAŞARISIZ')).slice(0, 5).join('\n');
        ipucu = `Önceki deneme adım kapısını geçti ama regresyonu bozdu (başka bir test kırıldı). O davranışı koruyarak adımı yeniden yap; kırılan testi değiştirme. Çıktının sonu:\n${basarisiz}\n${sonBayt(kapiLog, 1200)}`;
      } else if (neden === 'sure') {
        ipucu = `Önceki deneme ${SURE} sn içinde bitmedi; işi daha küçük tut.`;
        const tani = yapilandirilmisTani(oku(kapiLog), { komut: basarisizKapiKomutu, sinir: 1500 });
        if (tani.geriBildirim) ipucu += `\nSüre dolduktan sonra kapı yine koşuldu ve geçemedi; başarısız iddia:\n${tani.geriBildirim}`;
      }
      else if (neden === 'sorun') ipucu = `Önceki deneme SORUN.md bıraktı; sorunu gider ve adımı yeniden yap. SORUN.md:\n${sorunIcerik}`;
      // başarısız denemenin değişikliğini ana kopyada yama olarak sakla (boş yama yazılmaz)
      const yama = git('diff', '--cached', '--binary', CP).stdout;
      if (yama.trim()) {
        const p = yamaYolu(ANA_KOK, N, d, m);
        mkdirSync(dirname(p), { recursive: true });
        writeFileSync(p, yama);
      }
      // en iyi nokta: kapı geçmiş ama regresyon/standart kırmızıysa ölçü Infinity
      const olcu = neden === 'regresyon' || neden === 'standart' || (kapiGecti && neden === 'sure')
        ? Infinity
        : (neden === 'kapi' || neden === 'sure')
          ? ilerlemeOlcusu(oku(kapiLog), kapiDosyaMetni(basarisizKapiKomutu))
          : null;
      if (enIyi.guncelle({ olcu, yama, kurcalama: neden === 'kurcalama' })) {
        enIyiSenaryo = Number.isFinite(olcu) ? senaryoNumarasi(olcu, kapiDosyaMetni(basarisizKapiKomutu)) : null;
      }
      sifirla(); // temiz başlangıç (ignore'lanan metrik/log dosyaları kalır)
      const devam = !!enIyi.yama && yamaUygula(process.cwd(), enIyi.yama);
      if (devam) ipucu += ` Çalışma kopyasında önceki denemenin işi duruyor; onun üzerinden devam et${Number.isFinite(enIyiSenaryo) ? `, Senaryo ${enIyiSenaryo}'den başla` : ''}.`;
      if (neden === 'kota') kotaGoruldu = true;
      if (SAGLAYICI_TURLER.includes(neden)) { saglayiciNeden = neden; saglayiciMetin = oku(log) + '\n' + oku(log + '.err'); }
      yaz(`adım ${N}: ${m} deneme ${d} başarısız (${neden})`);
      if (neden !== 'yanit_yok' && !SAGLAYICI_TURLER.includes(neden)) SAGLAYICI = false; // sağlayıcı sorunu: eskale etme
      if (neden === 'sorun' && d === DENEME) { durdu = 'sorun'; break; } // SORUN.md çözülmediyse diğer modelleri boşuna deneme
      if (neden === 'butce') { durdu = 'butce'; break; }               // bu modelin bütçesi bitti: sıradaki modele geç
      if (neden === 'yanit_yok' || neden === 'kota' || neden === 'kimlik' || neden === 'model_yok') break; // yeniden denemek boşuna
      d++;
    }
    if (durdu === 'sorun') break;
  }
  if (!eskaleDenendi && !SAGLAYICI && durdu !== 'sorun' && ESKALE.length) {
    eskaleDenendi = true; DENEME = 1; gorev = 'eskale'; aday = ESKALE;
  } else break;
}
// Karar modeli: tüm modeller tükendi (çıkış 2 öncesi). PLAN'da "Görev karar:" varsa nedeni ucuz modele sordurur ve
// sonucu yazar; çıkış kodunu değiştirmez. Model yoksa ya da başarısızsa sessizce geçer.
function kararModeli() {
  if (planSatiri(plan, 'Görev karar') === null || !existsSync(join(SELF, 'mdk-karar.mjs'))) return;
  const girdi = join(LOGD, `karar-${N}.txt`);
  writeFileSync(girdi, `Son kapı çıktısı:\n${sonKapiLog ? kirp(oku(sonKapiLog)) : '(yok)'}\n\nSORUN.md:\n${sorunIcerik || '(yok)'}\n\nAdım:\n${blok}\n`);
  const r = spawnSync(process.execPath, [join(SELF, 'mdk-karar.mjs'), 'basarisizlik', girdi, PLAN, String(N)], { encoding: 'utf8', env: temizOrtam(), timeout: Number(e.MDK_KARAR_TAVAN || 240) * 1000, stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const j = JSON.parse((r.stdout || '').trim().split('\n').pop());
    yaz(`karar modeli: ${j.secim}${j.gerekce ? ` — ${j.gerekce}` : ''}`);
  } catch {}
}
if (durdu === 'butce') { yazDurum('', 0, 'eskale'); yaz(`adım ${N} eskale: modeller tükendi, en az biri token bütçesini (${butce}/model) aştı`); kararModeli(); sifirla(); await motoraYaz(['story_basladi', 'story_basarisiz'], { mesaj: `adım ${N}: başarısız (bütçe)` }); process.exit(2); }
if (SAGLAYICI) {
  yazDurum('', 0, 'saglayici', saglayiciNeden || undefined, hata.acilisZamani?.(saglayiciMetin) || undefined);
  if (kotaGoruldu) yaz(`adım ${N}: ücretsiz kota dolu (tüm modeller kota/sessizlik verdi)`);
  else if (saglayiciNeden) yaz(`adım ${N}: sağlayıcı sorunu (tüm modeller ${saglayiciNeden})`);
  else yaz(`adım ${N}: sağlayıcı yanıt vermiyor (tüm modeller ${ILK} sn içinde olay üretmedi)`);
  const bilgi = saglayiciNeden && iletiBul('saglayici', saglayiciNeden, saglayiciMetin);
  if (bilgi) { yaz(bilgi.ileti); yaz(bilgi.oneri); }
  sifirla();
  process.exit(6);
}
yazDurum('', 0, 'eskale'); yaz(`adım ${N} eskale: tüm modeller tükendi`); kararModeli();
sifirla();
await motoraYaz(['story_basladi', 'story_basarisiz'], { mesaj: `adım ${N}: başarısız (modeller tükendi)` }); // geri almadan sonra, kendi commit'iyle
process.exit(2);
