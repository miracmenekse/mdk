// İskelet ekran: yerel panel verisini köprüden ister ve durum çubuğunda gösterir.
// Ayrıntılı bölmeler sonraki story'lerde gelir.

const durum = document.getElementById('durum');

async function yukle() {
  try {
    const veri = await window.mdk.api('/api/durum');
    const kategori = veri.plan?.kategoriler?.length ?? 0;
    document.title = `MDK · ${veri.ad}`;
    durum.textContent = `${veri.ad} · ${kategori} epic · yerel sunucu`;
  } catch (hata) {
    durum.textContent = `Veri alınamadı: ${hata.message}`;
  }
}

yukle();
