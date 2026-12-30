import type { Plage } from "@/import/matrices";
import { EN_POINTS } from "@/import/mesures";
import type { Forme } from "@/import/plume";
import type { CvDocument } from "@/lib/cv";
import type { Reglages, Trace } from "@/lib/lettre";

export type Cadre = Plage & { nom: string };
type Porteur = { reglages?: Reglages };

const JEU = { x: 14, y: 5 };
const arrondir = (valeur: number) => Math.round(valeur * 100) / 100;

/** Place de l'en-tête, de chaque rubrique et de chaque étape, en points. */
export function lireCadres(feuille: HTMLElement): Cadre[] {
  const origine = feuille.getBoundingClientRect();
  return [...feuille.querySelectorAll<HTMLElement>("[data-rubrique], [data-bloc]")].map((bloc) => {
    const { left, top, width, height } = bloc.getBoundingClientRect();
    const [x, y, l, h] = [left - origine.left, top - origine.top, width, height].map((valeur) => valeur * EN_POINTS);
    return { x, y, l, h, nom: bloc.dataset.bloc ?? (bloc.dataset.rubrique as string) };
  });
}

/** Décale un tracé, dont les nombres vont par paires. */
function decaler(trace: string, { x, y }: Pick<Plage, "x" | "y">) {
  let rang = 0;
  return trace.replace(/-?\d+(\.\d+)?/g, (valeur) => `${arrondir(Number(valeur) - (rang++ % 2 ? y : x))}`);
}

const contient = (cadre: Cadre, { x, y, l, h }: Forme) =>
  x > cadre.x - JEU.x && x + l < cadre.x + cadre.l + JEU.x && y > cadre.y - JEU.y && y + h < cadre.y + cadre.h + JEU.y;

function trouver({ entete, sections }: CvDocument, nom: string): [Porteur, string] | null {
  if (nom === "entete") return [entete, "entete"];
  const porteur = sections.find(({ id }) => id === nom) ?? sections.flatMap(({ elements }) => elements).find(({ id }) => id === nom);
  return porteur ? [porteur, "bloc"] : null;
}

/** Confie chaque dessin au plus petit bloc qui l'entoure, pour qu'il se déplace avec lui ; sinon à la page. */
export function attacher(cv: CvDocument, formes: Forme[], cadres: Cadre[]) {
  for (const forme of formes) {
    const [cadre] = cadres.filter((essai) => contient(essai, forme)).sort((a, b) => a.h - b.h);
    const { trace, fond, bord, epais } = forme;
    const dessin: Trace = { d: decaler(trace, cadre ?? { x: 0, y: 0 }), fond, ...(bord && { bord, epais: arrondir(epais) }) };
    const [porteur, nom] = (cadre && trouver(cv, cadre.nom)) ?? [];
    if (porteur && nom)
      porteur.reglages = { ...porteur.reglages, [nom]: { ...porteur.reglages?.[nom], traces: [...(porteur.reglages?.[nom]?.traces ?? []), dessin] } };
    else if (cv.style.gabarit) cv.style.gabarit.traces = [...(cv.style.gabarit.traces ?? []), dessin];
  }
}
