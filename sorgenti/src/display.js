// Il tachimetro: tre rulli di latta con le cifre dipinte, come nei contachilometri di una volta. Girano davvero, dalla parte più corta.
const CIFRE = Array.from({ length: 30 }, (_, i) => i % 10).join('<br>');
/** Monta i rulli dentro el e restituisce mostra(numero). n = quante cifre */
export function display(el, n = 3) {
  el.innerHTML = `<span class="rullo"><i>${CIFRE}</i></span>`.repeat(n); el.setAttribute('role', 'img'); const R = [...el.querySelectorAll('i')], pos = R.map(() => 10);
  const metti = (k, p, scatto) => { R[k].style.transition = scatto ? 'none' : ''; R[k].style.transform = `translateY(${-p / 30 * 100}%)`; }; R.forEach((_, k) => metti(k, 10, true));
  return v => {
    const t = String(Math.min(10 ** n - 1, Math.max(0, v))).padStart(n, '0'); el.setAttribute('aria-label', String(v)); let zeri = true;
    for (let k = 0; k < n; k++) {
      const d = +t[k], giro = ((d - pos[k]) % 10 + 15) % 10 - 5; zeri = zeri && !d && k < n - 1; R[k].parentNode.classList.toggle('muto', zeri); if (!giro) continue; // gli zeri davanti restano in ombra
      if (pos[k] < 6 || pos[k] > 23) { pos[k] = 10 + pos[k] % 10; metti(k, pos[k], true); void R[k].offsetHeight; }
      metti(k, pos[k] += giro);
    }
  };
}
