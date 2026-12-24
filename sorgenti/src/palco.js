// Il palco è l'area di gioco ed è sempre orizzontale. Se il telefono resta in verticale (blocco rotazione,
// app che non ruota) il palco gira di 90 gradi: si gioca lo stesso, tenendo il telefono di lato.
export const palco = { larg: 0, alt: 0, girato: false };
const dita = matchMedia('(pointer: coarse)');

export function misuraPalco() {
  const w = innerWidth, h = innerHeight, g = h > w && dita.matches, r = document.documentElement;
  palco.girato = g; palco.larg = g ? h : w; palco.alt = g ? w : h;
  r.classList.toggle('girato', g); r.classList.toggle('basso', palco.alt < 440); // basso: impostazioni su due colonne
  r.style.setProperty('--L', palco.larg + 'px'); r.style.setProperty('--A', palco.alt + 'px');
  return palco;
}

/** Punto dello schermo -> punto del palco. */
export const sulPalco = (x, y) => palco.girato ? [y, palco.alt - x] : [x, y];

/** Riquadro di un elemento in coordinate del palco. */
export function riquadro(el) {
  const r = el.getBoundingClientRect();
  return palco.girato ? { x0: r.top, x1: r.bottom, y0: palco.alt - r.right, y1: palco.alt - r.left } : { x0: r.left, x1: r.right, y0: r.top, y1: r.bottom };
}
