// Kapı: story 252 — sohbet ekranının saf işlevleri (uygulama/ekran/sohbet.mjs). DOM gerekmez.
// Kullanım: node test/uygulama-sohbet.test.mjs
import assert from 'node:assert/strict';
import { bosDurum, olayIsle, kartYanitla, sohbetHtml } from '../uygulama/ekran/sohbet.mjs';

let d = bosDurum();
let h = sohbetHtml(d);
// Senaryo 5: yazma kutusu, gönder; Senaryo 6: mod seçici; Senaryo 7: durdur
assert.match(h, /id="sohbet-metin"/, 'yazma kutusu');
assert.match(h, /id="sohbet-mod"/, 'mod seçici');
assert.match(h, /value="plan"/);
assert.match(h, /value="acceptEdits"/);
assert.match(h, /value="auto"/, 'otomatik mod');
assert.match(h, /value="plan" selected/, 'başta plan');
assert.match(sohbetHtml(olayIsle(d, { tur: 'mod', mod: 'auto' })), /value="auto" selected/, 'plan onayında otomatiğe geçer');
assert.match(h, /Gönder/);
assert.match(h, /Durdur/);

// Senaryo 5: kullanıcının mesajı sohbete eklenir
d = olayIsle(d, { tur: 'kullanici', metin: 'Pano ekranını planla' });
assert.match(sohbetHtml(d), /Pano ekranını planla/);

// Senaryo 1: yanıt parça parça tek iletide birleşir, araçlar kısa satır
d = olayIsle(d, { tur: 'metin', parca: 'Mer' });
d = olayIsle(d, { tur: 'metin', parca: 'haba <b>' });
h = sohbetHtml(d);
assert.match(h, /Merhaba &lt;b&gt;/, 'parçalar birleşir ve kaçışlı');
assert.doesNotMatch(h, /<b>/, 'ham HTML yok');
d = olayIsle(d, { tur: 'arac', ad: 'Read', ozet: 'epic/7/is.md' });
h = sohbetHtml(d);
assert.match(h, /Read/);
assert.match(h, /epic\/7\/is\.md/);

// Senaryo 2: soru kartı, seçenekler düğme; yanıtlanınca "yanitlandi"
d = olayIsle(d, { tur: 'soru', id: 1, sorular: [{ question: 'Hangi ekran?', options: [{ label: 'Pano', description: 'a' }, { label: 'Epic', description: 'b' }] }] });
h = sohbetHtml(d);
assert.match(h, /data-soru="1"/);
assert.match(h, /Hangi ekran\?/);
assert.equal((h.match(/data-secenek=/g) || []).length, 2, 'iki seçenek düğmesi');
assert.match(h, />Pano</);
d = kartYanitla(d, 1);
assert.match(sohbetHtml(d), /data-soru="1"[^>]*yanitlandi|yanitlandi[^>]*data-soru="1"/, 'yanıtlanan kart işaretli');

// Senaryo 3: izin kartı
d = olayIsle(d, { tur: 'izin', id: 2, ad: 'Bash', ozet: 'npm test' });
h = sohbetHtml(d);
assert.match(h, /data-izin="2"/);
assert.match(h, /İzin ver/);
assert.match(h, /Reddet/);
assert.match(h, /npm test/);

// Senaryo 4: plan kartı
d = olayIsle(d, { tur: 'plan', id: 3, plan: '# Plan\n1. adım <x>' });
h = sohbetHtml(d);
assert.match(h, /data-plan="3"/);
assert.match(h, /<pre[^>]*>[\s\S]*1\. adım &lt;x&gt;[\s\S]*<\/pre>/);
assert.match(h, /Planı onayla/);
assert.match(h, /Yorum yaz/);

// bitti ve hata satırları
d = olayIsle(d, { tur: 'bitti', maliyet: 0.12, oturum: 'x' });
assert.match(sohbetHtml(d), /Hazır/);
assert.match(sohbetHtml(d), /0[.,]12/);
d = olayIsle(d, { tur: 'hata', ileti: 'claude bulunamadı' });
assert.match(sohbetHtml(d), /claude bulunamadı/);

// olayIsle saf: önceki durumu değiştirmez
const once = bosDurum();
olayIsle(once, { tur: 'metin', parca: 'x' });
assert.doesNotMatch(sohbetHtml(once), />x</);

console.log('uygulama-sohbet ok');
