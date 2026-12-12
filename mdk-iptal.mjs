// Epic iptali: bitmemiş story'leri iptal eder, bloklarını PLAN'dan silip
// epic/<no>/iptal/storyler.md'ye taşır; story olayları önce, Epic olayı sonra tek commit'te.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { adimBlogu } from './mdk-ortak.mjs';
import { ilklendir, uygula, yazVeUygula } from './mdk-motor.mjs';
import { indirge } from './mdk-fsm.mjs';
import { olaylariOku } from './mdk-olay.mjs';

const sayi = (x) => {
  if (x === null || x === undefined || x === '') return null;
  const n = Number(x);
  return Number.isFinite(n) ? n : null;
};

const kayit = (m, no) => (Array.isArray(m) ? m.find((x) => x && (x.no === no || x.id === no)) : m?.[no]);

// PLAN metninden verilen story bloklarını siler (bloklar silinmeden önceki metinden gelir).
function bloklariSil(plan, bloklar) {
  let yeni = plan;
  for (const b of bloklar) {
    yeni = yeni.includes(b + '\n') ? yeni.split(b + '\n').join('') : yeni.split(b).join('');
  }
  return yeni;
}

export async function epicIptal(kok, no) {
  const n = sayi(no);
  if (n === null) return { ok: false, neden: 'geçersiz Epic numarası' };

  await ilklendir(kok);
  const durum = indirge(olaylariOku(kok).olaylar);
  const epic = kayit(durum.epicler, n);
  if (!epic) return { ok: false, neden: `epic ${n} yok` };
  if (epic.durum === 'iptal') return { ok: false, neden: `epic ${n} zaten iptal` };
  if (epic.durum === 'tamamlandi' || epic.durum === 'arsiv') {
    return { ok: false, neden: `epic ${n} zaten tamamlandı` };
  }

  const storyler = (epic.storyler || []).map((x) => kayit(durum.storyler, x)).filter(Boolean);
  if (storyler.some((s) => s.durum === 'kosuyor')) {
    return { ok: false, neden: `epic ${n}: önce koşuyu durdur` };
  }
  const bitmemis = storyler.filter((s) => !['gecti', 'birlesti', 'iptal'].includes(s.durum));

  // Story olayları önce ve yalnız sahnelenir; tek commit Epic olayıyla atılır.
  for (const s of bitmemis) {
    await uygula(
      kok,
      {
        tur: 'story_iptal_edildi',
        varlik: 'story',
        veri: { no: s.no },
        aktor: 'kod',
        anahtar: `story_iptal_edildi:${s.no}:${randomUUID()}`,
      },
      { sahne: true },
    );
  }

  const dizin = join('epic', String(n), 'iptal');
  const olay = {
    tur: 'epic_iptal_edildi',
    varlik: 'epic',
    veri: { no: n },
    aktor: 'kod',
    anahtar: `epic_iptal_edildi:${n}:${randomUUID()}`,
  };

  return yazVeUygula(kok, olay, {
    mesaj: `epic ${n}: iptal`,
    ekYollar: [dizin],
    yaz: async () => {
      const plan = readFileSync(join(kok, 'PLAN.md'), 'utf8');
      const bloklar = bitmemis.map((s) => adimBlogu(plan, s.no)).filter(Boolean);
      mkdirSync(join(kok, dizin), { recursive: true });
      const metin = `# Epic ${n} — iptal edilen story'ler\n\n${bloklar.join('\n\n')}\n`;
      writeFileSync(join(kok, dizin, 'storyler.md'), metin);
      writeFileSync(join(kok, 'PLAN.md'), bloklariSil(plan, bloklar));
    },
  });
}
