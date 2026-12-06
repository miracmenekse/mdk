// Kapı: adım 286 — Panel ve Personalar ekranında giriş alanı sınırları kalkar.
// Çalıştırma: node test/sinirsiz-alanlar.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { yapilacaklarHtml, personaTakimHtml, epicDrawerHtml, etkiKartiHtml } from '../panel/ciz.mjs';
import { personaOrta } from '../uygulama/ekran/persona.mjs';
import { gonderilsinMi } from '../uygulama/ekran/pano.mjs';
import { yapilacakEkle } from '../panel/yapilacak.mjs';

const sayfa = readFileSync(new URL('../panel/index.html', import.meta.url), 'utf8');
const etiket = (etiketAdi, h) => {
  const m = h.match(new RegExp(`<textarea\\b[^>]*\\bname=["']${etiketAdi}["'][^>]*>`));
  return m ? m[0] : null;
};
const metinAlanlari = (h) => [...h.matchAll(/<textarea\b[^>]*\bname=["']metin["'][^>]*>/g)].map((m) => m[0]);

// Senaryo 1: Geliştirme sekmesindeki "Yeni iş…" kutusu 1.000 karakterlik çok satırlı metni kesmeden iş ekler.
{
  const h = yapilacaklarHtml([]);
  const baslik = etiket('baslik', h);
  assert.ok(baslik, 'Senaryo 1: "Yeni iş…" başlık alanı textarea olmalı');
  assert.match(baslik, /\brows=["']2["']/, 'Senaryo 1: başlık textarea rows="2" taşımalı');
  assert.match(baslik, /\brequired\b/, 'Senaryo 1: başlık alanı zorunlu kalmalı');
  assert.doesNotMatch(baslik, /maxlength/i, 'Senaryo 1: başlık textarea maxlength taşımamalı');
  assert.doesNotMatch(h, /maxlength/i, 'Senaryo 1: yapılacaklar formunda hiç maxlength kalmamalı');

  const uzunBaslik = 'a'.repeat(40) + '\n' + 'b'.repeat(959);
  assert.equal(uzunBaslik.length, 1000, 'Senaryo 1: metin 1.000 karakter olmalı');
  const liste = yapilacakEkle([], { baslik: uzunBaslik }, '2026-01-01T00:00:00.000Z');
  assert.equal(liste.length, 1, 'Senaryo 1: iş eklenmeli');
  assert.equal(liste[0].not, uzunBaslik, 'Senaryo 1: çok satırlı metnin hiçbir karakteri kesilmemeli');
}

// Senaryo 2: Shift+Enter yeni satır açar, Enter formu gönderir; IME sürerken Enter göndermez.
{
  const baslik = etiket('baslik', yapilacaklarHtml([]));
  assert.ok(baslik, 'Senaryo 2: başlık çok satırlı textarea olmalı (Shift+Enter yeni satır)');

  assert.equal(gonderilsinMi({ key: 'Enter', shiftKey: false, isComposing: false }), true, 'Senaryo 2: Enter göndermeli');
  assert.equal(gonderilsinMi({ key: 'Enter', shiftKey: true, isComposing: false }), false, 'Senaryo 2: Shift+Enter yeni satır açmalı');
  assert.equal(gonderilsinMi({ key: 'Enter', shiftKey: false, isComposing: true }), false, 'Senaryo 2: isComposing iken gönderilmemeli');
  assert.equal(gonderilsinMi({ key: 'a', shiftKey: false, isComposing: false }), false, 'Senaryo 2: başka tuş göndermemeli');

  assert.match(sayfa, /requestSubmit\s*\(/, 'Senaryo 2: panelde Enter form.requestSubmit() çağırmalı');
  assert.match(sayfa, /shiftKey/, 'Senaryo 2: panelde Shift+Enter ayırt edilmeli');
  assert.match(sayfa, /isComposing/, 'Senaryo 2: panelde isComposing ayırt edilmeli');
}

// Senaryo 3: Panel/uygulama karar ve yorum notları 5.000 karakteri tam kabul eder.
{
  const uzunNot = 'n'.repeat(5000);
  const epik = {
    no: 1,
    ad: 'Örnek',
    statu: 'analiz',
    karar: { tur: 'yorum', metin: uzunNot, ts: Date.now() },
  };
  const kararHtml = epicDrawerHtml(epik, { durum: 'bitti', plan: 'plan metni' }, false);
  const kararAlanlari = metinAlanlari(kararHtml);
  assert.ok(kararAlanlari.length >= 1, 'Senaryo 3: karar formunda not textarea olmalı');
  for (const alan of kararAlanlari) {
    assert.doesNotMatch(alan, /maxlength/i, 'Senaryo 3: karar/yorum notunda maxlength kalmamalı');
  }
  assert.ok(kararHtml.includes(uzunNot), 'Senaryo 3: 5.000 karakterlik not tam gösterilmeli');

  const etkiHtml = etkiKartiHtml({
    no: 2,
    baslik: 'Etki',
    deger: 3,
    tahmin: { token: 10, maliyet: 0, guven: 'dusuk' },
    dosya: '',
  });
  const etkiAlanlari = metinAlanlari(etkiHtml);
  assert.ok(etkiAlanlari.length >= 1, 'Senaryo 3: etki kartı karar formunda not textarea olmalı');
  for (const alan of etkiAlanlari) {
    assert.doesNotMatch(alan, /maxlength/i, 'Senaryo 3: etki karar notunda maxlength kalmamalı');
  }
}

// Senaryo 4: Personalar ekranında ad, optimize, körlük, soru ve yorum alanları uzun metni kesmez.
{
  const takim = {
    personalar: [
      { ad: 'A', optimize: 'o', korluk: 'k', soru: 's' },
      { ad: 'B', optimize: 'o2', yorumlar: [{ metin: 'y'.repeat(5000) }] },
    ],
  };

  const uygulamaHtml = personaOrta(takim);
  assert.doesNotMatch(uygulamaHtml, /maxlength/i, 'Senaryo 4: uygulama persona ekranında maxlength kalmamalı');
  for (const ad of ['ad', 'optimize', 'korluk', 'soru', 'metin']) {
    assert.match(uygulamaHtml, new RegExp(`name=["']${ad}["']`), `Senaryo 4: uygulamada ${ad} alanı kalmalı`);
  }
  assert.ok(uygulamaHtml.includes('y'.repeat(5000)), 'Senaryo 4: 5.000 karakterlik yorum tam görünmeli');

  const panelDuzenleme = personaTakimHtml(takim, 0);
  assert.doesNotMatch(panelDuzenleme, /maxlength/i, 'Senaryo 4: panel persona düzenleme/yorum alanlarında maxlength kalmamalı');
  for (const ad of ['ad', 'optimize', 'korluk', 'soru']) {
    assert.match(panelDuzenleme, new RegExp(`name=["']${ad}["']`), `Senaryo 4: panel düzenlemede ${ad} alanı kalmalı`);
  }
  assert.match(panelDuzenleme, /placeholder=["']yorum \/ geri bildirim["']/, 'Senaryo 4: panel yorum alanı kalmalı');

  const personaForm = sayfa.match(/<form[^>]*\bid=["']persona-ekle["'][^>]*>[\s\S]*?<\/form>/);
  assert.ok(personaForm, 'Senaryo 4: panel index.html persona formu bulunmalı');
  assert.doesNotMatch(personaForm[0], /maxlength/i, 'Senaryo 4: panel persona formunda maxlength kalmamalı');
  for (const ad of ['ad', 'optimize', 'korluk', 'soru']) {
    assert.match(personaForm[0], new RegExp(`name=["']${ad}["']`), `Senaryo 4: panel persona formunda ${ad} alanı kalmalı`);
  }
}

console.log('sinirsiz-alanlar.test ok');
