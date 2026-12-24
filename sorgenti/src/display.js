// Il tachimetro: tre rulli di latta con le cifre dipinte, come nei contachilometri di una volta. Girano davvero, dalla parte più corta.
const CIFRE = Array.from({ length: 30 }, (_, i) => i % 10).join('<br>');
/** Monta i rulli dentro el e restituisce mostra(numero). n = quante cifre; muti: gli zeri davanti restano in ombra; pausa: i numeri non cambiano più spesso di così (millisecondi), altrimenti accelerando i rulli stanno sempre a metà fra due cifre */
export function display(el, n = 3, muti = true, pausa = 180) {
  el.innerHTML = `<span class="rullo"><i>${CIFRE}</i></span>`.repeat(n); el.setAttribute('role', 'img'); const R = [...el.querySelectorAll('i')], pos = R.map(() => 10);
  const metti = (k, p, scatto) => { R[k].style.transition = scatto ? 'none' : ''; R[k].style.transform = `translateY(${-p / 30 * 100}%)`; }; R.forEach((_, k) => metti(k, 10, true));
  const scrivi = v => {
    const t = String(Math.min(10 ** n - 1, Math.max(0, v))).padStart(n, '0'); el.setAttribute('aria-label', String(v)); let zeri = true;
    for (let k = 0; k < n; k++) {
      const d = +t[k], giro = ((d - pos[k]) % 10 + 15) % 10 - 5; zeri = zeri && !d && k < n - 1; R[k].parentNode.classList.toggle('muto', muti && zeri); if (!giro) continue;
      if (pos[k] < 6 || pos[k] > 23) { pos[k] = 10 + pos[k] % 10; metti(k, pos[k], true); void R[k].offsetHeight; }
      metti(k, pos[k] += giro);
    }
  };
  let ultima = -1e9, timer = 0, ora = 0; const adesso = () => { timer = 0; ultima = performance.now(); scrivi(ora); };
  return v => { ora = v; if (timer) return; const manca = pausa - (performance.now() - ultima); if (manca <= 0) adesso(); else timer = setTimeout(adesso, manca); };
}
