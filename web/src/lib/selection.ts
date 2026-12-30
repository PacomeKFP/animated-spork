import { decrire, type Marques, marquesDe } from "@/lib/riche";

export type Bornes = { debut: number; fin: number };
export const FIN = Number.MAX_SAFE_INTEGER;

const zoneDe = (noeud: Node | null) => (noeud instanceof Element ? noeud : noeud?.parentElement)?.closest<HTMLElement>("[data-champ]") ?? null;

export function textesDe(zone: Node) {
  const noeuds = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
  const textes: Text[] = [];
  while (noeuds.nextNode()) textes.push(noeuds.currentNode as Text);
  return textes;
}

function distance(zone: HTMLElement, noeud: Node, rang: number) {
  const avant = document.createRange();
  avant.selectNodeContents(zone);
  avant.setEnd(noeud, rang);
  return avant.toString().length;
}

/** Zone de texte où se trouve la sélection, avec ses bornes en caractères. */
export function lireSelection(): ({ zone: HTMLElement } & Bornes) | null {
  const selection = getSelection();
  const plage = selection?.rangeCount ? selection.getRangeAt(0) : null;
  const zone = plage && zoneDe(plage.startContainer);
  if (!plage || !zone) return null;
  const debut = distance(zone, plage.startContainer, plage.startOffset);
  return { zone, debut, fin: zone.contains(plage.endContainer) ? distance(zone, plage.endContainer, plage.endOffset) : (zone.textContent?.length ?? debut) };
}

/** Noeud de texte et rang où tombe une position comptée en caractères. */
export function situer(zone: HTMLElement, position: number): [Node, number] {
  let reste = position;
  let dernier: [Node, number] = [zone, zone.childNodes.length];
  for (const texte of textesDe(zone)) {
    if (reste <= texte.length) return [texte, reste];
    reste -= texte.length;
    dernier = [texte, texte.length];
  }
  return dernier;
}

export function choisir(zone: HTMLElement, { debut, fin }: Bornes) {
  getSelection()?.setBaseAndExtent(...situer(zone, debut), ...situer(zone, fin));
}

/** Change les marques des caractères choisis, sans toucher aux paragraphes. */
export function marquer(zone: HTMLElement, { debut, fin }: Bornes, changer: (marques: Marques) => Marques) {
  let rang = 0;
  for (const texte of textesDe(zone)) {
    const [de, a] = [Math.max(debut - rang, 0), Math.min(fin - rang, texte.length)];
    rang += texte.length;
    if (de >= a) continue;
    const choisi = de ? texte.splitText(de) : texte;
    if (a - de < choisi.length) choisi.splitText(a - de);
    const enveloppe = document.createElement("span");
    enveloppe.dataset.marques = decrire(changer(marquesDe(choisi)));
    choisi.replaceWith(enveloppe);
    enveloppe.append(choisi);
  }
}
