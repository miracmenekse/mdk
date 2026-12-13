// Canlı sunucu: REST + SSE ile panel verisini 127.0.0.1'de sunar.

import { createServer } from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { watch, existsSync, readFileSync, writeFileSync, realpathSync, mkdirSync, renameSync } from 'node:fs';
import { join, resolve, isAbsolute, sep, basename, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { snapshot } from './durum.mjs';
import { depo, varsayilanCalistir } from './depo.mjs';
import { parse, epicDurum } from './plan.mjs';
import { kararEkle, isMdKararSatiri } from './karar.mjs';
import { gorevler, gorevModelYaz, SERBEST_MODELLER } from './gorev.mjs';
import { profilUygula } from './profil.mjs';
import { yapilacakOku, yapilacakEkle, yapilacakDurum, yapilacakTasi, yapilacakSil, yapilacakYaz, yapilacakEkYaz } from './yapilacak.mjs';
import { yazmaIzni, uzakAyar } from './uzak.mjs';
import { takimDenetle } from './persona.mjs';
import { doktorRaporu } from '../mdk-doktor.mjs';
import { planYapisi } from './plan-yapi.mjs';
import { yazVeUygula } from '../mdk-motor.mjs';
import { epicIptal } from '../mdk-iptal.mjs';
import { olaylariOku } from '../mdk-olay.mjs';
import { indirge } from '../mdk-fsm.mjs';
import { denetle as bekciDenetle } from '../mdk-bekci.mjs';
import { randomUUID } from 'node:crypto';

const IP = '127.0.0.1';

// doktor raporu önbelleği: kurulum denetimi açılışı kilitlemesin diye sonucu 60 sn saklar
let doktorOnbellek = null;
let doktorOnbellekZamani = 0;

// Epic'in deterministiklik özeti (345): Epic'e ait olaylarda (göç hariç) kod/insan/yz yüzdesi + bekçi bulgu sayısı.
// Olay günlüğü yoksa ya da Epic'in olayı yoksa null.
function deterministikOzet(kok, no) {
  if (!no || !/^\d+$/.test(no) || !existsSync(join(kok, '.mdk', 'olaylar.jsonl'))) return null;
  try {
    const { olaylar } = olaylariOku(kok);
    const d = indirge(olaylar);
    const epicNo = Number(no);
    const storyEpic = (n) => (d.storyler?.[n]?.epic ?? null);
    const sayac = { kod: 0, insan: 0, yz: 0 };
    for (const o of olaylar) {
      if (!(o.aktor in sayac)) continue; // göç olayları sayılmaz
      const n = Number(o.veri?.no);
      const ait = o.varlik === 'story' ? storyEpic(n) === epicNo : o.varlik === 'epic' && n === epicNo;
      if (ait) sayac[o.aktor]++;
    }
    const toplam = sayac.kod + sayac.insan + sayac.yz;
    if (!toplam) return null;
    const b = bekciDenetle(kok);
    const yuzde = (x) => Math.round((x / toplam) * 100);
    return { kod: yuzde(sayac.kod), insan: yuzde(sayac.insan), yz: yuzde(sayac.yz), bulgu: b.farklar.length + b.ihlaller.length + b.sahipsiz.length };
  } catch {
    return null;
  }
}

export async function baslat(dir, port, { calistir } = {}) {
  const kok = resolve(dir);
  const izlenecekler = ['PLAN.md', 'durum.json', 'metrikler.jsonl', 'yapilacaklar.json'].map((f) => join(kok, f));

  const clientler = new Set();
  let zamanlayici = null;

  // depo durumu git/gh çağırır (yavaş, ağlı): snapshot() senkron kalır, depo ayrı tazelenir
  const cal = calistir ?? varsayilanCalistir(kok);
  let sonDepo = await depo(kok, { calistir: cal }); // ilk /api/durum dolu gelsin
  // persona takımı: dosya yoksa ya da bozuksa boş şema; sunucu düşmez
  const personaTakim = () => {
    try {
      return JSON.parse(readFileSync(join(kok, 'persona', 'takim.json'), 'utf8'));
    } catch {
      return { personalar: [] };
    }
  };
  // görev modelleri: PLAN.md her anlık görüntüde okunur; okunamazsa boş liste
  const gorevListesi = () => {
    try {
      return gorevler(readFileSync(join(kok, 'PLAN.md'), 'utf8'));
    } catch {
      return [];
    }
  };
  const durum = () => ({
    ...snapshot(kok),
    depo: sonDepo,
    ad: basename(kok),
    personaTakim: personaTakim(),
    gorevler: gorevListesi(),
    serbestModeller: SERBEST_MODELLER,
  }); // ad: başlıkta proje adı

  const gonder = (res) => {
    res.write(`data: ${JSON.stringify(durum())}\n\n`);
  };

  const tumuneGonder = () => {
    zamanlayici = null;
    for (const res of [...clientler]) {
      try {
        gonder(res);
      } catch {
        clientler.delete(res);
      }
    }
  };

  const planla = () => {
    if (!zamanlayici) zamanlayici = setTimeout(tumuneGonder, 150);
  };

  let kapandi = false;
  const depoTazele = async () => {
    const d = await depo(kok, { calistir: cal });
    if (kapandi) return;
    sonDepo = d;
    planla();
  };
  // fetch yalnız git deposunda: açılışta beklemeden, sonra 5 dk'da bir; yerel durum dakikada bir
  const fetchVeTazele = async () => {
    await cal('git', ['fetch', '-q', 'origin']);
    await depoTazele();
  };
  const depoSaati = setInterval(depoTazele, 60000);
  depoSaati.unref();
  let fetchSaati = null;
  if (sonDepo.var) {
    fetchVeTazele();
    fetchSaati = setInterval(fetchVeTazele, 5 * 60000);
    fetchSaati.unref();
  }

  // etki/ altındaki kararlar ve taslaklar da paneli yeniden çizdirir.
  // Dizin açılışta yoksa sonradan oluştuğunda (karar ya da elle) izleme başlar;
  // böylece testlerin kendi mkdirSync çağrısı EEXIST ile düşmez.
  let etkiIzleyici = null;
  const etkiIzle = () => {
    if (etkiIzleyici) return;
    try {
      mkdirSync(join(kok, 'etki'), { recursive: true });
      etkiIzleyici = watch(join(kok, 'etki'), () => planla());
    } catch {
      // etki/ oluşturulamıyor ya da izlenemiyorsa karar yine kaydedilir
    }
  };

  // epic/ altındaki plan taslağı (epic/<no>/plan-taslak.md) da paneli canlı yeniden çizdirir: Epic ekranı SSE ile yenilenir.
  let epicIzleyici = null;
  const epicIzle = () => {
    if (epicIzleyici) return;
    try {
      mkdirSync(join(kok, 'epic'), { recursive: true });
      epicIzleyici = watch(join(kok, 'epic'), { recursive: true }, (olay, dosya) => {
        if (!dosya || /(^|[\\/])(plan-taslak|plan-gonderilen)\.md$/.test(String(dosya))) planla();
      });
    } catch {
      // epic/ izlenemiyorsa plan taslağı yine Epic ekranının yenilenmesinde okunur
    }
  };

  let izleyici = null;
  try {
    izleyici = watch(kok, (olay, dosya) => {
      if (dosya === 'etki') etkiIzle();
      if (dosya === 'epic') epicIzle();
      if (!dosya || izlenecekler.includes(join(kok, dosya))) planla();
    });
  } catch {
    // dizin yok ya da izlenemiyorsa SSE yalnızca ilk anlık görüntüyü gönderir
  }
  if (existsSync(join(kok, 'etki'))) etkiIzle();
  if (existsSync(join(kok, 'epic'))) epicIzle();

  const hata = (yanit, kod, neden) => {
    yanit.writeHead(kod, { 'content-type': 'application/json; charset=utf-8' });
    yanit.end(JSON.stringify({ hata: neden }));
  };

  const kararAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }

    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 5 * 1024 * 1024) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume(); // kalan gövdeyi boşalt, soketi kapatma
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      let plan;
      let planMetni;
      try {
        planMetni = readFileSync(join(kok, 'PLAN.md'), 'utf8');
        plan = parse(planMetni);
      } catch {
        hata(yanit, 404, 'PLAN.md okunamadı');
        return;
      }
      if (girdi?.epic !== undefined) {
        // epic kararı: adım araması yerine planda o no'lu kategori aranır
        let kategori = null;
        for (const k of plan.kategoriler) {
          if (k.no === girdi.epic) kategori = k;
        }
        if (!kategori) {
          // parse, `- Durum: iptal` Epic'ini kategoriye almaz; ham metinden ayırt edilir
          const kacis = String(girdi.epic).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const bas = new RegExp(`^##\\s+Epic\\s+${kacis}(?:\\s|—|$)`);
          let icinde = false;
          let iptal = false;
          for (const satir of planMetni.split('\n')) {
            if (/^##\s/.test(satir)) icinde = bas.test(satir);
            else if (icinde && /^-\s*Durum:\s*iptal\s*$/i.test(satir)) iptal = true;
          }
          hata(yanit, 404, iptal ? 'Epic yok ya da iptal edilmiş' : 'Epic yok ya da tamamlanmış');
          return;
        }
        if (epicDurum(kategori) === 'tamamlandi') {
          hata(yanit, 404, 'Epic yok ya da tamamlanmış');
          return;
        }
        if (epicDurum(kategori) === 'iptal') {
          hata(yanit, 404, 'Epic yok ya da iptal edilmiş');
          return;
        }
        // Tartışması bitmiş ve henüz onaylanmamış Epic'te onay kararı mdk-epic'e devredilir.
        if (girdi?.tur === 'onay' && !kategori.onay && epicTartismaOku(girdi.epic)?.durum === 'bitti') {
          const sonuc = await altSurec(epicBetik(), ['karar', String(girdi.epic), 'onay'], 60000);
          if (sonuc.kod !== 0) {
            const neden = String(sonuc.cikti || '').split(/\r?\n/).map((s) => s.trim()).find(Boolean) || 'karar verilemedi';
            yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
            yanit.end(JSON.stringify({ tamam: false, hata: neden }));
            return;
          }
        }
      } else {
        let adim = null;
        for (const kategori of plan.kategoriler) {
          for (const a of kategori.adimlar) {
            if (a.no === girdi?.no) adim = a;
          }
        }
        if (!adim || !adim.etki || adim.bitti) {
          hata(yanit, 404, 'adım yok, etki taşımıyor ya da bitmiş');
          return;
        }
      }

      let karar;
      try {
        karar = kararEkle(kok, girdi);
      } catch (e) {
        hata(yanit, 400, e.message);
        return;
      }

      if (girdi?.epic !== undefined) {
        const no = String(girdi.epic);
        const yol = join(kok, 'epic', no, 'is.md');
        try {
          const r = await yazVeUygula(
            kok,
            {
              tur: 'epic_karar_alindi',
              varlik: 'epic',
              veri: { no, tur: karar.tur, metin: karar.metin, ts: karar.ts },
              aktor: 'insan',
              anahtar: `epic_karar_alindi:${no}:${karar.ts}`,
            },
            {
              mesaj: `epic ${no}: ${karar.tur} kararı`,
              ekYollar: [`epic/${no}/is.md`],
              yaz: () => {
                // is.md yoksa (ya da Epic dizini yoksa) Kararlar bölümüyle oluştur
                mkdirSync(dirname(yol), { recursive: true });
                const eski = existsSync(yol) ? readFileSync(yol, 'utf8') : '';
                writeFileSync(yol, isMdKararSatiri(eski, karar));
              },
            },
          );
          if (!r.ok) {
            hata(yanit, 409, r.neden || 'motor reddetti');
            return;
          }
        } catch (e) {
          hata(yanit, 500, e.message || 'karar yazılamadı');
          return;
        }
      }

      etkiIzle();
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true, karar }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/karar-iletildi: kaydedilmiş Epic kararının Claude'a iletildiğini işaretler.
  const kararIletildiAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }

    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 5 * 1024 * 1024) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const no = typeof girdi?.epic === 'string' ? girdi.epic : String(girdi?.epic ?? '');
      const ts = Number(girdi?.ts);
      if (!/^[0-9.]{1,20}$/.test(no) || !Number.isInteger(ts)) {
        hata(yanit, 400, 'epic ve ts gerekli');
        return;
      }

      try {
        const r = await yazVeUygula(
          kok,
          {
            tur: 'karar_iletildi',
            varlik: 'epic',
            veri: { no, ts },
            aktor: 'insan',
            anahtar: `karar_iletildi:${no}:${ts}`,
          },
          { mesaj: `epic ${no}: karar iletildi` },
        );
        if (!r.ok) {
          hata(yanit, 409, r.neden || 'motor reddetti');
          return;
        }
      } catch (e) {
        hata(yanit, 500, e.message || 'iletim yazılamadı');
        return;
      }

      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/test: kök dizinde test/hepsi.mjs (yoksa bash test/hepsi.sh) koşar, sonucu döndürür
  const testAl = (yanit) => {
    const cocuk = existsSync(join(kok, 'test', 'hepsi.mjs'))
      ? spawn(process.execPath, ['test/hepsi.mjs'], { cwd: kok })
      : spawn('bash', ['test/hepsi.sh'], { cwd: kok });
    let cikti = '';
    const ekle = (parca) => {
      cikti += parca;
      if (cikti.length > 8000) cikti = cikti.slice(-8000);
    };
    cocuk.stdout.on('data', ekle);
    cocuk.stderr.on('data', ekle);
    const saat = setTimeout(() => {
      cocuk.kill('SIGKILL');
      cikti += '\n(süre doldu)';
    }, 600000); // tam regresyon Mac'te ~2.5 dk; Windows'ta süreç açmak daha yavaş
    saat.unref();
    let bitti = false;
    const bitir = (gecti) => {
      if (bitti) return;
      bitti = true;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ gecti, cikti: cikti.slice(-8000) }));
    };
    cocuk.on('error', () => bitir(false));
    cocuk.on('close', (kod) => bitir((kod | 0) === 0));
  };

  // POST /api/persona-takim: gövdeki takım JSON'u persona/takim.json'a yazılır
  // (ekle/sil/düzenle/yorum tek gövdeyle). Yol sabit; kullanıcı girdisiyle kurulmaz.
  const personaTakimAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 5 * 1024 * 1024) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume(); // kalan gövdeyi boşalt, soketi kapatma
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const sonuc = takimDenetle(girdi);
      if (!sonuc.tamam) {
        hata(yanit, 400, sonuc.hata);
        return;
      }

      try {
        mkdirSync(join(kok, 'persona'), { recursive: true });
        writeFileSync(join(kok, 'persona', 'takim.json'), JSON.stringify(sonuc.takim, null, 2) + '\n');
      } catch {
        hata(yanit, 500, 'takım kaydedilemedi');
        return;
      }
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/radar-isaret: bir değişeni izle/incele/geç olarak işaretler.
  // Gövde { repo, isaret }; repo son taramadaki adaylarda olmalı, gövde 2 KB'ı aşamaz.
  const radarIsaretAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume(); // kalan gövdeyi boşalt, soketi kapatma
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const isaret = girdi?.isaret;
      const repo = girdi?.repo;
      if (!['izle', 'incele', 'gec'].includes(isaret)) {
        hata(yanit, 400, 'isaret izle, incele ya da gec olmalı');
        return;
      }
      if (typeof repo !== 'string' || !repo) {
        hata(yanit, 400, 'repo gerekli');
        return;
      }

      let sonuc;
      try {
        sonuc = JSON.parse(readFileSync(join(kok, 'strateji', 'radar-sonuc.json'), 'utf8'));
      } catch {
        hata(yanit, 400, 'radar taraması yok');
        return;
      }
      const adaylar = Array.isArray(sonuc?.adaylar) ? sonuc.adaylar : [];
      if (!adaylar.some((a) => a?.repo === repo)) {
        hata(yanit, 400, 'repo son taramadaki adaylarda yok');
        return;
      }

      let defter = {};
      try {
        const okunan = JSON.parse(readFileSync(join(kok, 'strateji', 'radar-isaret.json'), 'utf8'));
        if (okunan && typeof okunan === 'object' && !Array.isArray(okunan)) defter = okunan;
      } catch {}
      defter[repo] = { isaret, ts: Date.now(), tarama: sonuc.ts };

      const yol = join(kok, 'strateji', 'radar-isaret.json');
      const gecici = join(kok, 'strateji', `radar-isaret.json.${process.pid}.tmp`);
      try {
        mkdirSync(join(kok, 'strateji'), { recursive: true });
        writeFileSync(gecici, JSON.stringify(defter, null, 2) + '\n');
        renameSync(gecici, yol);
      } catch {
        hata(yanit, 500, 'işaret kaydedilemedi');
        return;
      }
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true }));
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // Radar taraması: aynı anda tek çocuk süreç; son denemeden sonra 1 saat soğuma.
  const RADAR_GUN_MS = 86400000;
  const RADAR_SOGUMA_MS = 3600000;
  let radarCocuk = null;
  let radarSonDeneme = 0;

  const radarBetik = () => process.env.MDK_RADAR_BETIK
    ? resolve(process.env.MDK_RADAR_BETIK)
    : join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-radar.mjs');

  const radarTara = () => {
    if (radarCocuk) return false;
    radarSonDeneme = Date.now();
    try {
      const cocuk = spawn(process.execPath, [radarBetik(), kok], {
        cwd: kok,
        stdio: 'ignore',
        windowsHide: true,
      });
      radarCocuk = cocuk;
      const bitir = () => {
        if (radarCocuk === cocuk) radarCocuk = null;
      };
      cocuk.on('close', bitir);
      cocuk.on('error', bitir);
      cocuk.unref();
      return true;
    } catch {
      radarCocuk = null;
      return false;
    }
  };

  const radarZamani = (ts) => {
    const t = typeof ts === 'number' ? (ts < 1e12 ? ts * 1000 : ts) : Date.parse(ts);
    return Number.isFinite(t) ? t : null;
  };

  const radarKendiliginden = () => {
    if (radarCocuk) return;
    if (!existsSync(join(kok, 'strateji', 'radar.json'))) return;
    if (Date.now() - radarSonDeneme < RADAR_SOGUMA_MS) return;
    let sonTs = null;
    try {
      sonTs = radarZamani(JSON.parse(readFileSync(join(kok, 'strateji', 'radar-sonuc.json'), 'utf8')).ts);
    } catch {}
    if (sonTs !== null && Date.now() - sonTs <= 7 * RADAR_GUN_MS) return;
    radarTara();
  };

  const radarDurumVar = () =>
    existsSync(process.env.MDK_RADAR_BETIK ? resolve(process.env.MDK_RADAR_BETIK) : join(kok, 'mdk-radar.mjs')) ||
    existsSync(join(kok, 'strateji', 'radar.json'));

  // POST /api/gorev-model: `Görev <tür>:` satırındaki bir modeli değiştirir/yedek ekler.
  // Gövde { gorev, sira, model }; yalnız o satır yazılır, dosyanın geri kalanı korunur.
  // Yazımı motordan geçirir: göç → geçiş denetimi → yaz() → olay + izdüşüm + tek commit (git deposuysa).
  // Reddedilirse 409, yazım hatasında 500 döner ve false; dosya ve günlük değişmez.
  const motorla = async (yanit, olay, secenek, hataMetni = 'yazılamadı') => {
    try {
      const r = await yazVeUygula(kok, { aktor: 'insan', anahtar: `${olay.tur}:${randomUUID()}`, ...olay }, secenek);
      if (!r.ok) { hata(yanit, 409, r.neden || 'motor reddetti'); return false; }
      return true;
    } catch (e) {
      hata(yanit, 500, hataMetni);
      return false;
    }
  };

  const gorevModelAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 65536) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume(); // kalan gövdeyi boşalt, soketi kapatma
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      let yeni;
      try {
        const metin = readFileSync(join(kok, 'PLAN.md'), 'utf8');
        yeni = gorevModelYaz(metin, girdi?.gorev, girdi?.sira, girdi?.model);
      } catch (e) {
        hata(yanit, 400, e.message);
        return;
      }

      const olay = { tur: 'ayar_degisti', varlik: 'ayar', veri: { ayar: 'gorev', gorev: girdi?.gorev, sira: girdi?.sira, model: girdi?.model } };
      const ok = await motorla(yanit, olay, { mesaj: `ayar: görev ${girdi?.gorev}`, ekYollar: ['PLAN.md'], yaz: () => writeFileSync(join(kok, 'PLAN.md'), yeni) }, 'PLAN.md yazılamadı');
      if (!ok) return;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/profil: { ad } hazır profilini PLAN.md'nin `Görev` satırlarına tek seferde yazar.
  const profilAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      let metin;
      try {
        metin = readFileSync(join(kok, 'PLAN.md'), 'utf8');
      } catch {
        hata(yanit, 404, 'PLAN.md okunamadı');
        return;
      }

      let yeni;
      try {
        yeni = profilUygula(metin, girdi?.ad);
      } catch (e) {
        hata(yanit, 400, e.message);
        return;
      }

      const yol = join(kok, 'PLAN.md');
      const gecici = join(kok, `PLAN.md.${process.pid}.tmp`);
      const olay = { tur: 'ayar_degisti', varlik: 'ayar', veri: { ayar: 'profil', ad: girdi.ad } };
      const ok = await motorla(yanit, olay, { mesaj: `ayar: profil ${girdi.ad}`, ekYollar: ['PLAN.md'], yaz: () => { writeFileSync(gecici, yeni); renameSync(gecici, yol); } }, 'PLAN.md yazılamadı');
      if (!ok) return;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true, etkin: girdi.ad }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/yapilacak: { islem: 'ekle', baslik, not } | { islem: 'durum', id, durum } | { islem: 'tasi', id, yon }.
  // yapilacaklar.json yazılır; kök bir git deposuysa yalnız o dosya commit edilir (commit başarısızsa yine 200).
  const yapilacakAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const yapilacakSinir = 50 * 1024 * 1024;
    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > yapilacakSinir) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      let liste;
      let konu;
      let ekler = [];
      try {
        const eski = yapilacakOku(kok);
        if (girdi?.islem === 'ekle') {
          const id = Math.max(0, ...eski.map((o) => o.id)) + 1;
          try {
            ekler = yapilacakEkYaz(kok, id, girdi.ekler);
          } catch {
            hata(yanit, 500, 'ekler yazılamadı');
            return;
          }
          liste = yapilacakEkle(eski, { baslik: girdi.baslik, not: girdi.not, ekler }, new Date().toISOString());
          konu = `yapılacak: ekle #${liste.at(-1).id}`;
        } else if (girdi?.islem === 'durum') {
          liste = yapilacakDurum(eski, Number(girdi.id), girdi.durum);
          konu = `yapılacak: durum #${girdi.id}`;
        } else if (girdi?.islem === 'tasi') {
          liste = yapilacakTasi(eski, Number(girdi.id), Number(girdi.yon));
          konu = `yapılacak: tasi #${girdi.id}`;
        } else if (girdi?.islem === 'sil') {
          if (girdi.id == null || isNaN(Number(girdi.id))) throw new Error('id gerekli');
          liste = yapilacakSil(eski, Number(girdi.id));
          konu = `yapılacak: sil #${girdi.id}`;
        } else {
          throw new Error('bilinmeyen işlem');
        }
      } catch (e) {
        hata(yanit, 400, e.message);
        return;
      }

      const yollar = ['yapilacaklar.json'];
      if (girdi?.islem === 'ekle' && ekler.length) yollar.push(`yapilacak-ek/${liste.at(-1).id}`);
      const olay = girdi?.islem === 'ekle'
        ? { tur: 'pano_eklendi', varlik: 'pano', veri: { id: liste.at(-1).id, baslik: liste.at(-1).baslik, durum: 'bekliyor' } }
        : { tur: 'pano_degisti', varlik: 'pano', veri: { id: Number(girdi.id), islem: girdi.islem, ...(girdi.durum ? { durum: girdi.durum } : {}) } };
      const ok = await motorla(yanit, olay, { mesaj: konu, ekYollar: yollar, yaz: () => yapilacakYaz(kok, liste) }, 'yapilacaklar.json yazılamadı');
      if (!ok) return;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true, liste }));
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/yapilacak-epic: { id } → bekleyen, Epic'i olmayan işi `mdk-epic.mjs ac` ile Epic'e çevirir.
  // İş metni .mdk-log/yapilacak-<id>.md'ye yazılır; başlık ve dosya yolu argüman dizisi olarak geçer (kabuk yok).
  const yapilacakEpicAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const id = Number(girdi?.id);
      const oge = yapilacakOku(kok).find((o) => o.id === id);
      if (!oge) {
        hata(yanit, 400, 'iş bulunamadı');
        return;
      }
      if (oge.epic || oge.durum === 'bitti') {
        hata(yanit, 409, 'bu iş zaten Epic’e çevrilmiş ya da bitmiş');
        return;
      }

      const isDosyasi = join(kok, '.mdk-log', `yapilacak-${id}.md`);
      const ekler = Array.isArray(oge.ekler) ? oge.ekler : [];
      let isMetni = `# ${oge.baslik}\n\n${oge.not || ''}\n\nKaynak: yapılacaklar #${id} (panelden).\n`;
      if (ekler.length) isMetni += `\n## Ekler\n${ekler.map((p) => `- ${p}`).join('\n')}\n`;
      try {
        mkdirSync(dirname(isDosyasi), { recursive: true });
        writeFileSync(isDosyasi, isMetni);
      } catch {
        hata(yanit, 500, 'iş dosyası yazılamadı');
        return;
      }

      const betik = process.env.MDK_EPIC_BETIK || join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-epic.mjs');
      const cocuk = spawn(process.execPath, [betik, 'ac', oge.baslik, isDosyasi], { cwd: kok });
      let cikti = '';
      let hatali = '';
      let bitti = false;
      const bitir = (kod, neden) => {
        if (bitti) return;
        bitti = true;
        hata(yanit, kod, neden);
      };
      cocuk.stdout.on('data', (d) => { cikti += d; });
      cocuk.stderr.on('data', (d) => { hatali += d; });
      cocuk.on('error', () => bitir(500, 'Epic betiği başlatılamadı'));
      cocuk.on('close', async (kod) => {
        if (bitti) return;
        const satirlar = (s) => s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
        const sonSatir = (s) => satirlar(s).at(-1) || '';
        const son = sonSatir(cikti);
        if (kod !== 0 || !/^\d+$/.test(son)) {
          bitir(500, sonSatir(hatali) || son || 'Epic açılamadı');
          return;
        }
        const epic = Number(son);
        const yeni = yapilacakOku(kok).map((o) => (o.id === id ? { ...o, epic } : o));
        let sonuc;
        try {
          sonuc = await yazVeUygula(kok, { tur: 'pano_epic_baglandi', varlik: 'pano', veri: { id, epic }, aktor: 'insan', anahtar: `pano_epic_baglandi:${randomUUID()}` }, { mesaj: `yapılacak: epic #${id}`, ekYollar: ['yapilacaklar.json'], yaz: () => yapilacakYaz(kok, yeni) });
        } catch {
          bitir(500, 'yapilacaklar.json yazılamadı');
          return;
        }
        if (!sonuc.ok) { bitir(409, sonuc.neden || 'motor reddetti'); return; }
        bitti = true;
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ tamam: true, epic, liste: yeni }));
      });
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/kabul-onay: adımın kabul ölçütlerini onaylar; PLAN.md'de son `- Kabul:` satırının altına `- Kabul onayı: evet` ekler.
  const kabulOnayAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const no = Number(girdi?.adim);
      if (!Number.isFinite(no)) {
        hata(yanit, 400, 'adım no gerekli');
        return;
      }

      let metin;
      try {
        metin = readFileSync(join(kok, 'PLAN.md'), 'utf8');
      } catch {
        hata(yanit, 404, 'PLAN.md okunamadı');
        return;
      }

      const lines = metin.split('\n');
      let bas = -1;
      for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/^\s*-\s*\[[ xX]\]\s+(\d+)\.\s/);
        if (m && Number(m[1]) === no) { bas = i; break; }
      }
      if (bas < 0) {
        hata(yanit, 400, 'adım bulunamadı');
        return;
      }
      let son = lines.length;
      for (let i = bas + 1; i < lines.length; i++) {
        if (/^##\s/.test(lines[i]) || /^\s*-\s*\[[ xX]\]\s+\d+\.\s/.test(lines[i])) { son = i; break; }
      }

      let kabulIdx = -1;
      let onayVar = false;
      for (let i = bas; i < son; i++) {
        if (/^\s*-\s*Kabul onayı:\s*evet\b/i.test(lines[i])) onayVar = true;
        if (/^\s*-\s*Kabul:/i.test(lines[i]) && !/^\s*-\s*Kabul onayı:/i.test(lines[i])) kabulIdx = i;
      }
      if (kabulIdx < 0) {
        hata(yanit, 400, 'kabul ölçütü yok');
        return;
      }

      if (onayVar) {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ tamam: true }));
        return;
      }

      const indent = (lines[kabulIdx].match(/^(\s*)/) || ['', ''])[1];
      const cikti = [...lines];
      cikti.splice(kabulIdx + 1, 0, indent + '- Kabul onayı: evet');
      const yol = join(kok, 'PLAN.md');
      const gecici = join(kok, `PLAN.md.${process.pid}.tmp`);
      const olay = { tur: 'kabul_onaylandi', varlik: 'story', veri: { no } };
      const ok = await motorla(yanit, olay, { mesaj: `adım ${no}: kabul onayı`, ekYollar: ['PLAN.md'], yaz: () => { writeFileSync(gecici, cikti.join('\n')); renameSync(gecici, yol); } }, 'PLAN.md yazılamadı');
      if (!ok) return;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/epic-iptal: koşan story'si olmayan Epic'i iptal eder; koşan varsa 409 döner.
  const epicIptalAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const no = Number(girdi?.epic);
      if (!Number.isInteger(no) || no <= 0) {
        hata(yanit, 400, 'Epic no geçersiz');
        return;
      }

      let sonuc;
      try {
        sonuc = await epicIptal(kok, no);
      } catch {
        hata(yanit, 500, 'Epic iptal edilemedi');
        return;
      }
      if (!sonuc || sonuc.ok === false) {
        const neden = sonuc?.neden || 'Epic iptal edilemedi';
        hata(yanit, /koşuyu durdur/.test(neden) ? 409 : 400, neden);
        return;
      }
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true }));
      planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/adim-geri-al: biten bir adımı geri alır.
  const adimGeriAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', () => {
      if (kesildi) return;

      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const no = Number(girdi?.adim);
      if (!Number.isInteger(no) || no <= 0) {
        hata(yanit, 400, 'adım no geçersiz');
        return;
      }

      const betik = process.env.MDK_GERI_AL_BETIK || join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-geri-al.mjs');
      const sonuc = spawnSync(process.execPath, [betik, String(no)], { cwd: kok, encoding: 'utf8' });

      if (sonuc.status === 0) {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ tamam: true, adim: no }));
        planla();
      } else {
        const cikti = `${sonuc.stderr || ''}\n${sonuc.stdout || ''}`.trim();
        const sonSatir = cikti.split('\n').map((s) => s.trim()).filter(Boolean).pop() || 'geri alma başarısız';
        hata(yanit, 400, sonSatir);
      }
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // Alt süreç (node betik args): stdout+stderr ve çıkış kodu; süre dolarsa öldürülür. Hata fırlatmaz.
  const altSurec = (betik, args, sureMs) => new Promise((cozum) => {
    const cocuk = spawn(process.execPath, [betik, ...args], { cwd: kok, env: { ...process.env, MDK_DIZIN: kok } });
    let cikti = '';
    cocuk.stdout.on('data', (d) => { cikti += d; });
    cocuk.stderr.on('data', (d) => { cikti += d; });
    const saat = setTimeout(() => cocuk.kill('SIGKILL'), sureMs);
    cocuk.on('error', () => { clearTimeout(saat); cozum({ kod: 1, cikti }); });
    cocuk.on('close', (kod) => { clearTimeout(saat); cozum({ kod: kod ?? 1, cikti }); });
  });

  // Epic betiği: plan-onay, tartışma ve karar aynı betiği kullanır; MDK_EPIC_BETIK ile değiştirilebilir.
  const epicBetik = () => process.env.MDK_EPIC_BETIK || join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-epic.mjs');

  // epic/<no>/tartisma.json güvenli okuma: realpath kök içinde kalmalı; yoksa ya da bozuksa null.
  const epicTartismaOku = (no) => {
    try {
      const tam = realpathSync(join(kok, 'epic', String(no), 'tartisma.json'));
      const kokGercek = realpathSync(kok);
      if (tam !== kokGercek && !tam.startsWith(kokGercek + sep)) return null;
      return JSON.parse(readFileSync(tam, 'utf8'));
    } catch {
      return null;
    }
  };

  // Epic başına tek tartışma koşusu (no → çocuk süreç).
  const epicKosulari = new Map();

  // POST /api/epic-tartis: ağırlıkları doğrular, `mdk-epic.mjs tartis <no> --agirlik "A=2,B=1,C=0"`
  // arka planda başlar; yanıt betiği beklemeden 202 döner.
  const epicTartisAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 5 * 1024 * 1024) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', () => {
      if (kesildi) return;
      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }

      const no = String(girdi?.epic ?? '').trim();
      if (!/^\d+$/.test(no)) {
        hata(yanit, 400, 'epic no geçersiz');
        return;
      }

      const agirlik = girdi?.agirlik;
      if (agirlik === null || typeof agirlik !== 'object' || Array.isArray(agirlik)) {
        hata(yanit, 400, 'agirlik nesne olmalı');
        return;
      }
      const personalar = personaTakim()?.personalar;
      const adlar = Array.isArray(personalar) ? personalar.map((p) => p?.ad).filter((a) => typeof a === 'string') : [];
      const ciftler = [];
      let dolu = 0;
      for (const ad of adlar) {
        const n = Number(agirlik[ad] ?? 0);
        if (!Number.isFinite(n) || n < 0) {
          hata(yanit, 400, `${ad} ağırlığı geçersiz`);
          return;
        }
        if (n !== 0) dolu++;
        ciftler.push(`${ad}=${n}`);
      }
      if (dolu < 2) {
        hata(yanit, 400, '×0 dışında en az iki persona gerekli');
        return;
      }

      if (epicKosulari.has(no) || epicTartismaOku(no)?.durum === 'suruyor') {
        hata(yanit, 409, `epic ${no} tartışması zaten sürüyor`);
        return;
      }

      try {
        const cocuk = spawn(process.execPath, [epicBetik(), 'tartis', no, '--agirlik', ciftler.join(',')], {
          cwd: kok,
          env: { ...process.env, MDK_DIZIN: kok },
          stdio: 'ignore',
          windowsHide: true,
        });
        epicKosulari.set(no, cocuk);
        const bitir = () => {
          if (epicKosulari.get(no) === cocuk) epicKosulari.delete(no);
        };
        cocuk.on('close', bitir);
        cocuk.on('error', bitir);
        cocuk.unref();
      } catch (e) {
        hata(yanit, 500, e.message || 'tartışma başlatılamadı');
        return;
      }

      yanit.writeHead(202, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ tamam: true, epic: no }));
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // POST /api/plan-onay: gönderilmiş planı `node mdk-epic.mjs plan-onay <no>` ile onaylar.
  const planOnayAl = (istek, yanit) => {
    const izin = yazmaIzni(istek.headers, uzakAyar(kok));
    if (!izin.izin) {
      hata(yanit, 403, izin.neden);
      return;
    }
    const tip = String(istek.headers['content-type'] || '');
    if (!tip.startsWith('application/json')) {
      hata(yanit, 415, 'içerik türü application/json olmalı');
      return;
    }

    const parcalar = [];
    let boy = 0;
    let kesildi = false;
    istek.on('data', (parca) => {
      if (kesildi) return;
      boy += parca.length;
      if (boy > 2048) {
        kesildi = true;
        yanit.writeHead(413).end();
        istek.resume();
        return;
      }
      parcalar.push(parca);
    });

    istek.on('end', async () => {
      if (kesildi) return;
      let girdi;
      try {
        girdi = JSON.parse(Buffer.concat(parcalar).toString('utf8'));
      } catch {
        hata(yanit, 400, 'gövde geçerli JSON değil');
        return;
      }
      const no = String(girdi?.epic ?? '').trim();
      if (!/^\d+$/.test(no)) {
        hata(yanit, 400, 'epic no geçersiz');
        return;
      }

      const betik = process.env.MDK_EPIC_BETIK || join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-epic.mjs');
      const sonuc = await altSurec(betik, ['plan-onay', no], 60000);
      const govde = sonuc.kod === 0
        ? { tamam: true }
        : { tamam: false, hata: String(sonuc.cikti || '').split(/\r?\n/).map((s) => s.trim()).find(Boolean) || 'plan onaylanamadı' };
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify(govde));
      if (sonuc.kod === 0) planla();
    });

    istek.on('error', () => {
      if (kesildi) return;
      kesildi = true;
      hata(yanit, 400, 'istek okunamadı');
    });
  };

  // Kısa önbellek: durum çubuğu sık istenir, alt süreci her seferinde koşturmaz.
  const onbellek = new Map();
  const onbellekli = async (anahtar, tutmaMs, uret) => {
    const simdi = Date.now();
    const o = onbellek.get(anahtar);
    if (o && simdi - o.zaman < tutmaMs) return o.veri;
    const veri = await uret();
    onbellek.set(anahtar, { zaman: simdi, veri });
    return veri;
  };

  // GET /api/maliyet?ay=YYYY-AA: mdk-maliyet.mjs --ay <ay> --json (60 sn önbellek); hata olursa { hata }
  const maliyetAl = async (istek, yanit) => {
    const ay = new URL(istek.url, 'http://x').searchParams.get('ay') ?? '';
    if (!/^\d{4}-\d{2}$/.test(ay)) {
      hata(yanit, 400, 'ay YYYY-AA biçiminde olmalı');
      return;
    }
    const veri = await onbellekli('maliyet:' + ay, 60000, async () => {
      const betik = join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-maliyet.mjs');
      const sonuc = await altSurec(betik, ['--ay', ay, '--json'], 60000);
      if (sonuc.kod !== 0) return { hata: sonuc.cikti.trim().split('\n').pop() || 'maliyet alınamadı' };
      try {
        return JSON.parse(sonuc.cikti);
      } catch {
        return { hata: 'maliyet çıktısı okunamadı' };
      }
    });
    yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    yanit.end(JSON.stringify(veri));
  };

  // GET /api/orca: mdk-orca.mjs hazir çıkış kodu 0 ise { hazir: true } (30 sn önbellek).
  // MDK_ORCA alt süreçte ortamdan devralınır.
  const orcaAl = async (yanit) => {
    const veri = await onbellekli('orca', 30000, async () => {
      const betik = join(fileURLToPath(new URL('..', import.meta.url)), 'mdk-orca.mjs');
      const sonuc = await altSurec(betik, ['hazir'], 20000);
      return { hazir: sonuc.kod === 0 };
    });
    yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
    yanit.end(JSON.stringify(veri));
  };

  const sunucu = createServer((istek, yanit) => {
    const { pathname } = new URL(istek.url, 'http://x');

    if (istek.method === 'POST' && pathname === '/api/karar') {
      kararAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/karar-iletildi') {
      kararIletildiAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/plan-onay') {
      planOnayAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/epic-tartis') {
      epicTartisAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/persona-takim') {
      personaTakimAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/gorev-model') {
      gorevModelAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/profil') {
      profilAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/yapilacak') {
      yapilacakAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/yapilacak-epic') {
      yapilacakEpicAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/kabul-onay') {
      kabulOnayAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/adim-geri-al') {
      adimGeriAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/epic-iptal') {
      epicIptalAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/radar-isaret') {
      radarIsaretAl(istek, yanit);
      return;
    }

    if (istek.method === 'POST' && pathname === '/api/radar-tara') {
      if (radarCocuk) {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ basladi: false, suruyor: true }));
      } else if (radarTara()) {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ basladi: true }));
      } else {
        hata(yanit, 500, 'radar taraması başlatılamadı');
      }
      return;
    }

    if (pathname === '/api/test') {
      if (istek.method !== 'POST') {
        yanit.writeHead(405).end();
        return;
      }
      const izin = yazmaIzni(istek.headers, uzakAyar(kok));
      if (!izin.izin || izin.kaynak !== 'yerel') {
        yanit.writeHead(403, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({
          gecti: false,
          cikti: "Testler yalnız Mac'ten çalıştırılır",
        }));
        return;
      }
      testAl(yanit);
      return;
    }

    if (istek.method !== 'GET') {
      yanit.writeHead(405).end();
      return;
    }

    if (pathname === '/api/durum') {
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify(durum()));
      return;
    }

    if (istek.method === 'GET' && pathname === '/api/maliyet') {
      maliyetAl(istek, yanit).catch(() => hata(yanit, 500, 'maliyet alınamadı'));
      return;
    }

    if (istek.method === 'GET' && pathname === '/api/orca') {
      orcaAl(yanit).catch(() => hata(yanit, 500, 'orca durumu alınamadı'));
      return;
    }

    if (pathname === '/api/doktor') {
      const yenile = new URL(istek.url, 'http://x').searchParams.get('yenile') === '1';
      const simdi = Date.now();
      // kurulum denetimi paneli kilitlemesin: sonuç 60 sn bellekte saklanır, ?yenile=1 taze denetim yapar
      if (!yenile && doktorOnbellek && simdi - doktorOnbellekZamani < 60000) {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify(doktorOnbellek));
        return;
      }
      const rapor = doktorRaporu(process.env);
      doktorOnbellek = rapor;
      doktorOnbellekZamani = simdi;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify(rapor));
      return;
    }

    if (pathname === '/api/arastirma') {
      // dosya yoksa ya da bozuksa boş şema; sunucu düşmez
      let veri = { adaylar: [], birlesimler: [] };
      try {
        veri = JSON.parse(readFileSync(join(kok, 'arastirma', 'arastirma.json'), 'utf8'));
      } catch {}
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify(veri));
      return;
    }

    if (pathname === '/api/radar') {
      radarKendiliginden();
      // dosyalar yoksa ya da bozuksa boş şema; sunucu düşmez
      let veri = { sonuc: null, isaretler: {} };
      try {
        const sonuc = JSON.parse(readFileSync(join(kok, 'strateji', 'radar-sonuc.json'), 'utf8'));
        let isaretler = {};
        try {
          const okunan = JSON.parse(readFileSync(join(kok, 'strateji', 'radar-isaret.json'), 'utf8'));
          if (okunan && typeof okunan === 'object') {
            // yalnız bu taramaya ait işaretler "bu haftanın işareti" sayılır
            for (const [repo, i] of Object.entries(okunan)) {
              if (i && i.tarama === sonuc.ts) isaretler[repo] = i;
            }
          }
        } catch {}
        veri = { sonuc, isaretler };
      } catch {}
      // tarayıcı yoksa eski istemcilerin yanıtı değişmesin
      if (radarDurumVar()) veri.taraniyor = radarCocuk !== null;
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify(veri));
      return;
    }

    if (pathname === '/api/persona') {
      // ?adim=<no> : o adımın `- Persona:` yolundaki persona-tur/<zaman>/ozet.md
      const no = Number(new URL(istek.url, 'http://x').searchParams.get('adim'));
      let persona = null;
      for (const k of snapshot(kok).plan.kategoriler) {
        for (const a of k.adimlar) if (a.no === no) persona = a.persona || null;
      }
      if (!persona) {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ adim: no, ozet: null }));
        return;
      }
      // yol güvenliği (/dosya ile aynı): mutlak/".." yok, realpath kök içinde
      if (isAbsolute(persona) || persona.split(/[\\/]/).includes('..')) {
        yanit.writeHead(400).end('geçersiz yol');
        return;
      }
      let tam;
      try {
        tam = realpathSync(join(kok, persona, 'ozet.md'));
      } catch {
        yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
        yanit.end(JSON.stringify({ adim: no, ozet: null }));
        return;
      }
      const kokGercek = realpathSync(kok);
      if (tam !== kokGercek && !tam.startsWith(kokGercek + sep)) {
        yanit.writeHead(400).end('geçersiz yol');
        return;
      }
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ adim: no, ozet: readFileSync(tam, 'utf8') }));
      return;
    }

    if (istek.method === 'GET' && pathname === '/api/epic-is') {
      // ?no=<epic> : epic/<no>/is.md (iş dosyası); yalnız sayısal no, dosya yoksa is: null
      const no = new URL(istek.url, 'http://x').searchParams.get('no') ?? '';
      if (!/^\d+(\.\d+)?$/.test(no)) {
        hata(yanit, 400, 'no sayısal olmalı');
        return;
      }
      let is = null;
      try {
        const kokGercek = realpathSync(kok);
        const tam = realpathSync(join(kok, 'epic', no, 'is.md'));
        if (tam === kokGercek || tam.startsWith(kokGercek + sep)) is = readFileSync(tam, 'utf8');
      } catch {
        // dosya yoksa is null kalır
      }
      // oturum: epic/<no>/oturum.json'da kayıtlı Claude oturum kimliği var mı (Devam et / Oturumu aç seçimi için)
      let oturum = false;
      try {
        oturum = Boolean(JSON.parse(readFileSync(join(kok, 'epic', no, 'oturum.json'), 'utf8')).oturum);
      } catch {
        // dosya yoksa oturum yoktur
      }
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ no, is, oturum }));
      return;
    }

    if (pathname === '/api/epic') {
      // ?no=<epic> : o epic'in `- Tartışma:` yolundaki tartisma.json
      const no = new URL(istek.url, 'http://x').searchParams.get('no');
      let kategori = null;
      try {
        const plan = parse(readFileSync(join(kok, 'PLAN.md'), 'utf8'));
        for (const k of plan.kategoriler) {
          if (k.no === no && k.tartisma) kategori = k;
        }
      } catch {
        // PLAN.md okunamazsa tartisma null kalır
      }
      let tartisma = null;
      if (kategori) {
        // yol güvenliği (/api/persona ile aynı): mutlak/".." yok, realpath kök içinde
        const yol = kategori.tartisma;
        if (isAbsolute(yol) || yol.split(/[\\/]/).includes('..')) {
          yanit.writeHead(400).end('geçersiz yol');
          return;
        }
        let tam;
        try {
          tam = realpathSync(join(kok, yol, 'tartisma.json'));
        } catch {
          // dosya yoksa tartisma null kalır
          tam = null;
        }
        if (tam) {
          const kokGercek = realpathSync(kok);
          if (tam !== kokGercek && !tam.startsWith(kokGercek + sep)) {
            yanit.writeHead(400).end('geçersiz yol');
            return;
          }
          try {
            tartisma = JSON.parse(readFileSync(tam, 'utf8'));
          } catch {
            tartisma = null;
          }
        }
      }
      if (tartisma === null && no && /^\d+$/.test(no)) {
        // PLAN'da `- Tartışma:` yoksa epic/<no>/tartisma.json doğrudan okunur (aynı yol güvenliği).
        tartisma = epicTartismaOku(no);
      }
      let planMetni = null;
      let isMetni = null;
      let taslakMetni = null;
      let gonderilenMetni = null;
      if (no && /^\d+$/.test(no)) {
        try {
          const kokGercek = realpathSync(kok);
          const guvenliOku = (dosyaAdi) => {
            try {
              const tam = realpathSync(join(kok, 'epic', no, dosyaAdi));
              if (tam !== kokGercek && !tam.startsWith(kokGercek + sep)) return null;
              return readFileSync(tam, 'utf8');
            } catch {
              return null;
            }
          };
          planMetni = guvenliOku('plan.md');
          isMetni = guvenliOku('is.md');
          taslakMetni = guvenliOku('plan-taslak.md');
          gonderilenMetni = guvenliOku('plan-gonderilen.md');
        } catch {}
      }
      // yapılandırılmış plan: taslak (PreToolUse), gönderilen ve onaylı (plan.md) aynı biçimde sunulur
      const taslak = taslakMetni !== null ? { yapi: planYapisi(taslakMetni) } : null;
      const onayli = planMetni !== null ? { yapi: planYapisi(planMetni) } : null;
      const gonderilen = gonderilenMetni !== null ? { yapi: planYapisi(gonderilenMetni) } : null;
      // kararlar: olay durumundaki Epic karar kayıtları (iletildi bilgisi dahil)
      let kararlar = [];
      try {
        const epicler = indirge(olaylariOku(kok).olaylar).epicler;
        const ep = Array.isArray(epicler)
          ? epicler.find((x) => x && String(x.no) === String(no))
          : epicler?.[no];
        if (Array.isArray(ep?.kararlar)) kararlar = ep.kararlar;
      } catch {
        // olay günlüğü okunamazsa kararlar boş kalır
      }
      yanit.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      yanit.end(JSON.stringify({ no, tartisma, plan: planMetni, is: isMetni, taslak, onayli, gonderilen, kararlar, deterministik: deterministikOzet(kok, no) }));
      return;
    }

    if (pathname === '/olay') {
      yanit.writeHead(200, {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache',
        connection: 'keep-alive',
      });
      gonder(yanit);
      clientler.add(yanit);
      istek.on('close', () => clientler.delete(yanit));
      return;
    }

    if (pathname === '/') {
      const dosya = join(fileURLToPath(new URL('.', import.meta.url)), 'index.html');
      if (existsSync(dosya)) {
        yanit.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
        yanit.end(readFileSync(dosya));
      } else {
        yanit.writeHead(404).end('bulunamadı');
      }
      return;
    }

    if (pathname === '/dosya') {
      // ?yol=etki/... : proje içi .html dosyası; ".." ve mutlak yol reddedilir
      const yol = new URL(istek.url, 'http://x').searchParams.get('yol') || '';
      const gecerli =
        yol !== '' &&
        !yol.startsWith('/') &&
        !isAbsolute(yol) &&
        !yol.split(/[\\/]/).includes('..') &&
        /\.html$/i.test(yol);
      if (!gecerli) {
        yanit.writeHead(400).end('geçersiz yol');
        return;
      }
      let tam;
      try {
        tam = realpathSync(join(kok, yol));
      } catch {
        yanit.writeHead(404).end();
        return;
      }
      const kokGercek = realpathSync(kok);
      if (tam !== kokGercek && !tam.startsWith(kokGercek + sep)) {
        yanit.writeHead(400).end('geçersiz yol');
        return;
      }
      if (!existsSync(tam)) {
        yanit.writeHead(404).end();
        return;
      }
      // ?goster=once|sonra : yalnız o <svg id> figürü görünür (içerik silinmez); sabit stil, kullanıcı girdisi yazılmaz
      const goster = new URL(istek.url, 'http://x').searchParams.get('goster');
      let icerik = readFileSync(tam);
      if (goster !== null) {
        if (goster !== 'once' && goster !== 'sonra') {
          yanit.writeHead(400).end('geçersiz goster');
          return;
        }
        const stil = `<style>body > figure { display: none } body > figure:has(#${goster}) { display: block }</style>`;
        const metin = icerik.toString('utf8');
        icerik = Buffer.from(metin.includes('</head>') ? metin.replace('</head>', stil + '</head>') : stil + metin, 'utf8');
      }
      yanit.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      yanit.end(icerik);
      return;
    }

    if (pathname === '/ciz.mjs' || pathname === '/persona.mjs') {
      // yalnızca çizim ve persona modülleri; diğer panel dosyaları sunulmaz
      const dosya = join(fileURLToPath(new URL('.', import.meta.url)), pathname.slice(1));
      if (existsSync(dosya)) {
        yanit.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store' });
        yanit.end(readFileSync(dosya));
      } else {
        yanit.writeHead(404).end();
      }
      return;
    }

    yanit.writeHead(404).end();
  });

  await new Promise((coz, ret) => {
    sunucu.once('error', ret);
    sunucu.listen(port, IP, () => coz());
  });

  return {
    port: sunucu.address().port,
    kapat() {
      kapandi = true;
      clearTimeout(zamanlayici);
      clearInterval(depoSaati);
      clearInterval(fetchSaati);
      izleyici?.close();
      etkiIzleyici?.close();
      epicIzleyici?.close();
      for (const res of clientler) res.end();
      clientler.clear();
      sunucu.closeAllConnections();
      return new Promise((coz) => sunucu.close(() => coz()));
    },
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const dizin = process.argv[2] || '.';
  const portu = Number(process.argv[3]) || 4747;
  const s = await baslat(dizin, portu);
  console.log(`http://127.0.0.1:${s.port}  (dizin: ${resolve(dizin)})`);
}
