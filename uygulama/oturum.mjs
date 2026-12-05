// Oturum yöneticisi (story 251): uygulama, Claude Code'u arka planda plan modunda başlatır ve olayları sade biçimde verir.
// Gerçek SDK yalnız `sorgu` verilmezse ya da MDK_OTURUM_SAHTE ile sahte modül seçilmezse dinamik yüklenir; içe aktarımda yan etki yok.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { planOzeti } from './tek-onay.mjs';

const burada = dirname(fileURLToPath(import.meta.url));

const KIMLIK_DOSYASI = (kok, epic) => join(kok, 'epic', String(epic), 'oturum.json');

function kimlikOku(dosya) {
  try { return JSON.parse(readFileSync(dosya, 'utf8')).oturum || null; } catch { return null; }
}

function kimlikYaz(dosya, oturum) {
  mkdirSync(join(dosya, '..'), { recursive: true });
  writeFileSync(dosya, JSON.stringify({ oturum }, null, 2) + '\n');
}

async function sorguSec() {
  if (process.env.MDK_OTURUM_SAHTE) {
    const m = await import(pathToFileURL(process.env.MDK_OTURUM_SAHTE).href);
    return m.query;
  }
  return (await import('@anthropic-ai/claude-agent-sdk')).query;
}

const ozetle = (girdi = {}) => String(girdi.file_path || girdi.command || girdi.pattern || '').slice(0, 120);

// Akışlı istem: kuyruk + async üreteç. Kuyruk kapanınca üreteç biter.
function kuyrukYarat(ilk) {
  const bekleyen = [];
  let bekleyenSöz = null;
  let kapali = false;
  const sirala = (metin) => ({ type: 'user', message: { role: 'user', content: metin }, parent_tool_use_id: null, session_id: '' });
  bekleyen.push(sirala(ilk));
  async function* uret() {
    while (true) {
      if (bekleyen.length) { yield bekleyen.shift(); continue; }
      if (kapali) return;
      await new Promise((coz) => { bekleyenSöz = coz; });
      bekleyenSöz = null;
    }
  }
  const it = {
    uret: uret(),
    ekle(metin) {
      if (kapali) return;
      bekleyen.push(sirala(metin));
      if (bekleyenSöz) bekleyenSöz();
    },
    kapat() {
      kapali = true;
      if (bekleyenSöz) bekleyenSöz();
    },
  };
  return it;
}

export const ONAY_SONRASI_MOD = 'auto';

// Plan metni: girdide `plan` varsa o, yoksa `planFilePath` dosyası (okunamazsa '').
const planMetni = (girdi) => {
  if (typeof girdi.plan === 'string') return girdi.plan;
  try { return readFileSync(girdi.planFilePath, 'utf8'); } catch { return ''; }
};

export function oturumAc({ kok, epic, istem, mod = 'plan', devam = false, olay, sorgu, mdkKok = join(burada, '..'), planOnay }) {
  const dosya = KIMLIK_DOSYASI(kok, epic);
  const kuyruk = kuyrukYarat(istem);
  const bekleyen = new Map();
  let sayac = 0;
  let q = null;
  let oturum = devam ? kimlikOku(dosya) : null;
  const yay = (o) => { try { olay(o); } catch { /* olay işleyicisi hatası oturumu düşürmesin */ } };

  // canUseTool: karar, söz olarak bekler; yanıt izinYanit/soruYanit/planYanit ile çözülür
  const bekle = (ad, girdi, plan, bildir) => new Promise((coz) => {
    const id = ++sayac;
    bekleyen.set(id, { coz, girdi, ad, plan });
    bildir(id);
  });
  const canUseTool = async (ad, girdi) => {
    if (ad === 'ExitPlanMode') {
      const plan = planMetni(girdi);
      const ozet = await planOzeti(plan, mdkKok).catch(() => null);
      return bekle(ad, girdi, plan, (id) => yay({ tur: 'plan', id, plan, ozet }));
    }
    return bekle(ad, girdi, null, (id) => {
      if (ad === 'AskUserQuestion') yay({ tur: 'soru', id, sorular: girdi.questions });
      else yay({ tur: 'izin', id, ad, ozet: ozetle(girdi) });
    });
  };

  const al = (id) => { const s = bekleyen.get(id); if (s) bekleyen.delete(id); return s; };

  const calistir = async () => {
    try {
      const sorgu_ = sorgu || await sorguSec();
      const secenekler = {
        cwd: kok,
        permissionMode: mod,
        includePartialMessages: true,
        canUseTool,
        ...(devam && oturum ? { resume: oturum } : {}),
      };
      q = sorgu_({ prompt: kuyruk.uret, options: secenekler });
      for await (const ileti of q) {
        if (ileti.type === 'system' && ileti.subtype === 'init') {
          oturum = ileti.session_id;
          kimlikYaz(dosya, oturum);
          yay({ tur: 'basladi', oturum });
        } else if (ileti.type === 'stream_event') {
          const e = ileti.event || {};
          if (e.type === 'content_block_delta' && e.delta?.type === 'text_delta') yay({ tur: 'metin', parca: e.delta.text });
        } else if (ileti.type === 'assistant') {
          for (const blok of ileti.message?.content || []) {
            if (blok.type === 'tool_use' && blok.name !== 'AskUserQuestion' && blok.name !== 'ExitPlanMode') {
              yay({ tur: 'arac', ad: blok.name, ozet: ozetle(blok.input) });
            }
          }
        } else if (ileti.type === 'result') {
          yay({ tur: 'bitti', maliyet: ileti.total_cost_usd, oturum: ileti.session_id || oturum });
        }
      }
    } catch (hata) {
      yay({ tur: 'hata', ileti: String(hata?.message || hata) });
    } finally {
      kuyruk.kapat();
    }
  };

  calistir();

  return {
    gonder(metin) { kuyruk.ekle(metin); },

    izinYanit(id, izin, not) {
      const s = al(id); if (!s) return;
      s.coz(izin
        ? { behavior: 'allow', updatedInput: s.girdi }
        : { behavior: 'deny', message: not || 'Kullanıcı reddetti' });
    },

    soruYanit(id, cevaplar) {
      const s = al(id); if (!s) return;
      s.coz({ behavior: 'allow', updatedInput: { ...s.girdi, answers: cevaplar } });
    },

    async planYanit(id, onay, not) {
      const s = bekleyen.get(id); if (!s) return;
      // Uygulamada tek onay: önce story'ler PLAN.md'ye yazılır; yazılamazsa plan Claude'a geri çevrilir, mod değişmez.
      if (onay && planOnay) {
        const sonuc = await planOnay(s.plan);
        if (!bekleyen.has(id)) return; // bu arada durdurulduysa karar zaten verildi
        al(id);
        if (!sonuc.tamam) {
          s.coz({ behavior: 'deny', message: `Plan onaylanamadı: ${sonuc.hata}. Story'leri PLAN.md biçiminde (- [ ] N. + Kabul + Ne + Kapı) yeniden sun.` });
          // kapanmaz: oturum açık kalır, Claude planı düzeltip yeniden sunabilir
          yay({ tur: 'hata', ileti: `Plan onaylanamadı: ${sonuc.hata}`, kapanmaz: true });
          return;
        }
        s.coz({ behavior: 'allow', updatedInput: s.girdi, updatedPermissions: [{ type: 'setMode', mode: ONAY_SONRASI_MOD, destination: 'session' }] });
        yay({ tur: 'mod', mod: ONAY_SONRASI_MOD });
        yay({ tur: 'plan-onay', story: sonuc.story, senaryo: sonuc.senaryo });
        return;
      }
      al(id);
      // Onaylanan plan terminaldeki gibi kendiliğinden ilerler: oturum Auto moda geçer
      // (güvenli işler sorulmaz, riskli işler yine izin kartı olur).
      s.coz(onay
        ? { behavior: 'allow', updatedInput: s.girdi, updatedPermissions: [{ type: 'setMode', mode: ONAY_SONRASI_MOD, destination: 'session' }] }
        : { behavior: 'deny', message: not || 'Plan reddedildi' });
      if (onay) yay({ tur: 'mod', mod: ONAY_SONRASI_MOD });
    },

    async modDegistir(yeniMod) {
      if (q?.setPermissionMode) await q.setPermissionMode(yeniMod);
    },

    async durdur() {
      kuyruk.kapat();
      for (const [id] of bekleyen) al(id)?.coz({ behavior: 'deny', message: 'Oturum durduruldu' });
      if (q?.interrupt) await q.interrupt();
    },
  };
}
