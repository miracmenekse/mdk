// Sol ekran menüsü: uygulamanın üst düzey ekranları. Seçili olan işaretlenir.
// Menü her ekranda görünür; ekranlar arasında geçiş bu düğmelerle yapılır.

const OGE = [
  ['pano', 'Pano'],
  ['modeller', 'Modeller'],
  ['depo', 'Depo'],
  ['arastirma', 'Araştırma'],
  ['persona', 'Personalar'],
];

export function menuHtml(secili) {
  const dugmeler = OGE.map(([ekran, etiket]) => {
    const isaret = ekran === secili ? ` class="menu-oge secili" aria-current="page"` : ' class="menu-oge"';
    return `<button type="button"${isaret} data-ekran="${ekran}">${etiket}</button>`;
  }).join('');
  return `<nav class="menu" aria-label="Ekranlar">${dugmeler}</nav>`;
}
