type Positions = Map<string, { x: number; y: number }>;

const cleDe = ({ dataset }: HTMLElement) => dataset.bloc ?? `rubrique-${dataset.rubrique}`;
const TRAJET = { duration: 280, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };

export function relever(page: HTMLElement): Positions {
  const cadre = page.getBoundingClientRect();
  const placer = (objet: HTMLElement) => {
    const { left, top } = objet.getBoundingClientRect();
    return [cleDe(objet), { x: left - cadre.left, y: top - cadre.top }] as const;
  };
  return new Map([...page.querySelectorAll<HTMLElement>("section[data-rubrique], [data-bloc]")].map(placer));
}

export function glisserDepuis(page: HTMLElement, avant: Positions) {
  const apres = relever(page);
  const ecart = (cle: string) => ({ x: (avant.get(cle)?.x ?? 0) - (apres.get(cle)?.x ?? 0), y: (avant.get(cle)?.y ?? 0) - (apres.get(cle)?.y ?? 0) });
  for (const objet of page.querySelectorAll<HTMLElement>("section[data-rubrique], [data-bloc]")) {
    const parente = objet.dataset.bloc && objet.closest<HTMLElement>("section[data-rubrique]");
    if (!avant.has(cleDe(objet)) || (parente && !avant.has(cleDe(parente)))) continue;
    const propre = ecart(cleDe(objet));
    const portee = parente ? ecart(cleDe(parente)) : { x: 0, y: 0 };
    const [x, y] = [propre.x - portee.x, propre.y - portee.y];
    if (Math.abs(x) + Math.abs(y) > 2) objet.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "none" }], TRAJET);
  }
}
