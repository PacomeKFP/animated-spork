import type { PDFPageProxy } from "pdfjs-dist";
import { POLICES, type Police } from "@/lib/polices";
import type { Style } from "@/lib/styles";

type Mot = { texte: string; hauteur: number; police: Police };

const PROCHES: [RegExp, Police][] = [
  [/times|tinos|termes|nimbusrom|liberationserif/, "crimson-pro"],
  [/cambria|caladea|^cm|lmroman|latinmodern|computermodern/, "source-serif-4"],
  [/georgia|bookantiqua|palatino/, "lora"],
  [/garamond/, "eb-garamond"],
  [/bodoni|didot/, "playfair-display"],
  [/calibri|carlito|lato|opensans|candara|aptos/, "source-sans-3"],
  [/futura|centurygothic|avenir|gothic/, "jost"],
  [/segoe|verdana|tahoma|trebuchet/, "work-sans"],
];
const RUBRIQUE = /^(exp[ée]rience|formation|comp[ée]tence|langue|projet|education|skills|profil)/i;

function rapprocher(nom: string, genre: string): Police {
  const simple = nom
    .replace(/^[A-Z]{6}\+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  const exacte = (Object.keys(POLICES) as Police[]).find((police) => simple.includes(police.replace(/-\d$/, "").replace(/-/g, "")));
  return exacte ?? PROCHES.find(([motif]) => motif.test(simple))?.[1] ?? (genre === "serif" ? "crimson-pro" : "inter");
}

function dominante(mots: Mot[]) {
  const poids = new Map<Police, number>();
  for (const { police, texte } of mots) poids.set(police, (poids.get(police) ?? 0) + texte.length);
  return [...poids].sort((a, b) => b[1] - a[1])[0]?.[0];
}

function mediane(mots: Mot[]) {
  const hauteurs = mots.map(({ hauteur }) => hauteur).sort((a, b) => a - b);
  return hauteurs[Math.floor(hauteurs.length / 2)];
}

/** Polices et capitales lues dans le PDF, après l'affichage de la page qui charge ses polices. */
export async function lireLettres(page: PDFPageProxy): Promise<Partial<Style>> {
  const { items, styles } = await page.getTextContent();
  const nommer = (cle: string): string => (page.commonObjs.has(cle) ? page.commonObjs.get(cle).name : "") ?? "";
  const mots = items.flatMap((item) =>
    "str" in item && item.str.trim()
      ? [{ texte: item.str.trim(), hauteur: item.height, police: rapprocher(nommer(item.fontName), styles[item.fontName].fontFamily) }]
      : [],
  );
  const police = dominante(mots);
  if (!police) return {};
  const corps = mediane(mots);
  const titres = mots.filter(({ texte }) => RUBRIQUE.test(texte) && texte.length < 40);
  const hauts = titres.filter(({ texte }) => texte === texte.toUpperCase());
  return { police, titrage: dominante(mots.filter(({ hauteur }) => hauteur > corps * 1.15)) ?? police, capitales: hauts.length > titres.length / 2 };
}
