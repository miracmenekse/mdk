// Terminal ekranı (story 258): Epic'in orta bölmesinde gerçek Claude Code terminali (xterm.js).
// Süreç ana süreçte yaşar (uygulama/terminal.mjs); bu ekran yalnız bağlanır. Ekrandan çıkıp dönünce
// önceki çıktı tampondan yeniden yazılır, Claude yeniden başlamaz.
// xterm yalnız terminalBagla çağrılınca yüklenir: ekran.mjs Node testlerinde de içe aktarılabilsin.

const TEMA = { background: '#1e1e1e', foreground: '#e6e8ec', cursor: '#d97757', selectionBackground: '#264f78' };

export function terminalBagla({ kap, mdk, epic }) {
  let birakildi = false;
  const temizlik = [];
  const birak = () => {
    birakildi = true;
    while (temizlik.length) { try { temizlik.pop()(); } catch { /* bırakırken hata önemsiz */ } }
  };

  (async () => {
    const [{ Terminal }, { FitAddon }] = await Promise.all([
      import('../node_modules/@xterm/xterm/lib/xterm.mjs'),
      import('../node_modules/@xterm/addon-fit/lib/addon-fit.mjs'),
    ]);
    if (birakildi) return;
    const term = new Terminal({ fontFamily: 'Menlo, Consolas, monospace', fontSize: 13, cursorBlink: true, theme: TEMA, scrollback: 10000 });
    const sigdir = new FitAddon();
    term.loadAddon(sigdir);
    term.open(kap);
    temizlik.push(() => term.dispose());
    const uydur = () => {
      if (!kap.isConnected || !kap.clientWidth || !kap.clientHeight) return;
      try { sigdir.fit(); } catch { return; }
      mdk.terminal.boyut({ epic, cols: term.cols, rows: term.rows }).catch(() => {});
    };
    uydur();

    // Tampon gelene kadar canlı parçalar atılır: tampon onları zaten içerir (IPC sırası korunur)
    let hazir = false;
    const buEpic = (olay) => String(olay?.epic) === String(epic);
    temizlik.push(mdk.terminal.veri((olay) => { if (hazir && buEpic(olay)) term.write(olay.parca); }));
    temizlik.push(mdk.terminal.cikis((olay) => { if (hazir && buEpic(olay)) term.write('\r\n\x1b[2m[Claude kapandı]\x1b[0m\r\n'); }));
    const { acik, tampon } = await mdk.terminal.tampon({ epic });
    if (birakildi) return;
    hazir = true;
    if (tampon) term.write(tampon);
    else if (!acik) term.write('\x1b[2mOturum yok. Sağdaki "Oturumu aç" ile başlat.\x1b[0m\r\n');

    const yazma = term.onData((v) => { mdk.terminal.yaz({ epic, veri: v }).catch(() => {}); });
    temizlik.push(() => yazma.dispose());
    const gozcu = new ResizeObserver(() => uydur());
    gozcu.observe(kap);
    temizlik.push(() => gozcu.disconnect());
    const pencere = globalThis.window;
    const pencereYeniden = () => uydur();
    pencere?.addEventListener?.('resize', pencereYeniden);
    temizlik.push(() => pencere?.removeEventListener?.('resize', pencereYeniden));
    uydur();
    term.focus();
  })().catch((e) => {
    if (!birakildi) kap.textContent = `Terminal açılamadı: ${e?.message ?? e}`;
  });

  return birak;
}
