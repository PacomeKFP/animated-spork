type Suivi = { bouger: (x: number, y: number) => void; lacher: (x: number, y: number) => void; finir: () => void };

const BORD = 60;
const VITESSE = 14;

function defiler(zone: Element | null, y: number) {
  if (!zone) return;
  const { top, bottom } = zone.getBoundingClientRect();
  if (y < top + BORD) zone.scrollBy(0, -VITESSE);
  if (y > bottom - BORD) zone.scrollBy(0, VITESSE);
}

/** Suit le pointeur une fois par image, défile près des bords et s'annule avec Échap. */
export function suivrePointeur(depart: { clientX: number; clientY: number }, zone: Element | null, { bouger, lacher, finir }: Suivi) {
  let [x, y] = [depart.clientX, depart.clientY];
  let image = 0;
  const ecoute = new AbortController();
  const dessiner = () => {
    defiler(zone, y);
    bouger(x, y);
    image = requestAnimationFrame(dessiner);
  };
  const arreter = () => {
    cancelAnimationFrame(image);
    ecoute.abort();
    finir();
  };
  const terminer = () => {
    arreter();
    lacher(x, y);
  };
  const options = { signal: ecoute.signal };
  addEventListener("pointermove", (evenement) => ([x, y] = [evenement.clientX, evenement.clientY]), options);
  addEventListener("pointerup", terminer, options);
  addEventListener("pointercancel", arreter, options);
  addEventListener("keydown", ({ key }) => key === "Escape" && arreter(), options);
  image = requestAnimationFrame(dessiner);
}
