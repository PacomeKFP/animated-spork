export type Marque = "b" | "n" | "i" | "u" | "c" | "e" | "k" | "s" | "p" | "a" | "m";
export type Marques = Partial<Record<Marque, string>>;
export type Passage = { texte: string; marques: Marques };

export const MARQUES = {
  gras: "b",
  maigre: "n",
  italique: "i",
  souligne: "u",
  accent: "c",
  exposant: "e",
  couleur: "k",
  taille: "s",
  police: "p",
  lien: "a",
  mots: "m",
} as const satisfies Record<string, Marque>;

const ORDRE: Marque[] = ["a", "m", "p", "s", "k", "c", "b", "n", "i", "u", "e"];
const BALISES = /(<\/?[abceikmnpsu](?: [^<>]*)?>)/;
const BALISE = /^<(\/?)([abceikmnpsu])(?: ([^<>]*))?>$/;

const memes = (une: Marques, autre: Marques) => ORDRE.every((marque) => une[marque] === autre[marque]);

const RESULTAT = /^Résultat : /;

/** Découpe « texte <b>gras</b> » en passages portant chacun toutes leurs marques. */
export function analyser(texte: string): Passage[] {
  const ouvertes: [Marque, string][] = [];
  const passages: Passage[] = [];
  for (const morceau of texte.replace(RESULTAT, "<b>Résultat :</b> ").split(BALISES)) {
    const [, fin, marque, valeur = ""] = BALISE.exec(morceau) ?? [];
    if (!marque && morceau) passages.push({ texte: morceau, marques: Object.fromEntries(ouvertes) });
    if (!marque) continue;
    const rang = ouvertes.findLastIndex(([nom]) => nom === marque);
    if (!fin) ouvertes.push([marque as Marque, valeur]);
    else if (rang >= 0) ouvertes.splice(rang, 1);
  }
  return passages;
}

function reunir(passages: Passage[]) {
  const reunis: Passage[] = [];
  for (const { texte, marques } of passages) {
    const dernier = reunis.at(-1);
    if (dernier && memes(dernier.marques, marques)) dernier.texte += texte;
    else if (texte) reunis.push({ texte, marques });
  }
  return reunis;
}

function baliser({ texte, marques }: Passage) {
  const posees = ORDRE.filter((marque) => marques[marque] !== undefined);
  const ouvrir = posees.map((marque) => `<${marque}${marques[marque] ? ` ${marques[marque]}` : ""}>`).join("");
  return `${ouvrir}${texte}${posees
    .reverse()
    .map((marque) => `</${marque}>`)
    .join("")}`;
}

export const assembler = (passages: Passage[]) => reunir(passages).map(baliser).join("");
/** Retour à la ligne forcé à l'intérieur d'un paragraphe. */
export const RETOUR = "\u2028";
const INSECABLES = /\u00a0(?![\d%:;!?€»])/g;
export const propre = (texte: string) =>
  texte
    .replaceAll("\u200b", "")
    .replace(INSECABLES, " ")
    .replace(/[^\S\u2028\u00a0]+/g, " ")
    .trim();
export const brut = (texte: string) => texte.replace(new RegExp(BALISES, "g"), "");
export const vide = (texte: string) => !brut(texte).trim();

export const decrire = (marques: Marques) => JSON.stringify(marques);
export const marquesDe = (noeud: Node | null): Marques => {
  const enveloppe = (noeud instanceof Element ? noeud : noeud?.parentElement)?.closest<HTMLElement>("[data-marques]");
  return enveloppe ? JSON.parse(enveloppe.dataset.marques as string) : {};
};

/** Relit une zone modifiée à l'écran sous sa forme enregistrée. */
export function relire(zone: Node): string {
  const noeuds = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const passages: Passage[] = [];
  while (noeuds.nextNode()) {
    const { currentNode: noeud } = noeuds;
    const texte = noeud instanceof Text ? noeud.data : noeud.nodeName === "BR" ? RETOUR : "";
    passages.push({ texte, marques: marquesDe(noeud) });
  }
  return propre(assembler(passages));
}
