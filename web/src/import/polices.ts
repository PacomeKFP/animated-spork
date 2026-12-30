import type { PDFPageProxy } from "pdfjs-dist";
import type { Signe } from "@/import/plume";
import type { Police } from "@/lib/polices";

/** « ecart » : largeur moyenne à ajouter à chaque lettre pour retrouver celle du fichier, en fraction de la taille. */
export type Fonte = { police: Police; gras: boolean; demi?: boolean; italique: boolean; icones: boolean; ecart: number };
type Forme = Pick<Fonte, "gras" | "demi" | "italique" | "icones">;
/** Largeurs d'une police pour une suite de lettres, en fraction de sa taille. */
export type Mesurer = (police: Police, lettres: string[], forme: Forme) => Promise<number[]>;

const EQUIVALENTES: [RegExp, Police][] = [
  [/calibri|carlito/, "carlito"],
  [/arial|helvetica|liberationsans|arimo|nimbussan/, "arimo"],
  [/timesnew|times|tinos|liberationserif|nimbusrom|termes/, "tinos"],
  [/cambria|caladea/, "caladea"],
  [/georgia|gelasio/, "gelasio"],
  [/^lm|latinmodern|^cm[a-z]*\d|^sf[a-z]{2}\d|computermodern|cmu/, "latin-modern"],
  [/sourcesans/, "source-sans-3"],
  [/sourceserif/, "source-serif-4"],
  [/plexsans/, "ibm-plex-sans"],
  [/garamond/, "eb-garamond"],
  [/baskerville/, "libre-baskerville"],
  [/playfair/, "playfair-display"],
  [/crimson/, "crimson-pro"],
  [/cormorant/, "cormorant-garamond"],
];
const DIRECTES: Police[] = [
  "figtree",
  "inter",
  "work-sans",
  "dm-sans",
  "montserrat",
  "poppins",
  "raleway",
  "nunito",
  "jost",
  "lora",
  "roboto",
  "open-sans",
  "lato",
];
const ICONES = /awesome|icon|glyph|material|symbols?$|wingdings|webdings|dingbat|academicon/;

const simplifier = (nom: string) =>
  nom
    .replace(/^[A-Z]{6}\+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

const connue = (nom: string) => EQUIVALENTES.find(([motif]) => motif.test(nom))?.[1] ?? DIRECTES.find((police) => nom.includes(police.replaceAll("-", "")));

const candidates = [...DIRECTES, ...new Set(EQUIVALENTES.map(([, police]) => police))];

/** Compare les largeurs du fichier à celles d'une police : écart moyen, et distance lettre à lettre. */
async function comparer(signes: Signe[], police: Police, forme: Forme, mesurer: Mesurer) {
  const lettres = signes.filter(({ texte }) => /^[\p{L}\d]$/u.test(texte));
  const connues = [...new Set(lettres.map(({ texte }) => texte))];
  const largeurs = new Map((await mesurer(police, connues, forme)).map((largeur, rang) => [connues[rang], largeur]));
  const ecarts = lettres.map(({ texte, l, taille }) => l / taille - (largeurs.get(texte) as number));
  const moyenne = (valeurs: number[]) => valeurs.reduce((somme, valeur) => somme + valeur, 0) / Math.max(1, valeurs.length);
  return { police, ecart: moyenne(ecarts), distance: moyenne(ecarts.map(Math.abs)) };
}

/** Le gras se lit dans le nom, ou à défaut dans les largeurs : il faut qu'elles collent nettement mieux. */
const MIEUX = 0.6;

async function lireFonte(nom: string, signes: Signe[], mesurer?: Mesurer): Promise<Fonte> {
  const demi = /semi|demi/.test(nom);
  const forme = { gras: demi || /bold|black|heavy|(^|[a-z])bd$/.test(nom), demi, italique: /italic|oblique|ital$|slanted/.test(nom), icones: ICONES.test(nom) };
  const police = connue(nom);
  if (forme.icones || !mesurer) return { police: police ?? "arimo", ecart: 0, ...forme };
  const essayer = async (poids: Pick<Fonte, "gras" | "demi">) => {
    const essais = await Promise.all((police ? [police] : candidates).map((essai) => comparer(signes, essai, { ...forme, ...poids }, mesurer)));
    return { ...essais.sort((a, b) => a.distance - b.distance)[0], ...poids };
  };
  const annonce = await essayer({ gras: forme.gras, demi });
  const grasses = forme.gras ? [] : [await essayer({ gras: true, demi: true }), await essayer({ gras: true, demi: false })];
  const [grasse] = grasses.sort((a, b) => a.distance - b.distance);
  const { distance: _, ...choix } = grasse && grasse.distance < MIEUX * annonce.distance ? grasse : annonce;
  return { ...forme, ...choix };
}

/** Associe chaque police du fichier à celle de la plateforme qui la remplace le mieux. */
export async function lireFontes(page: PDFPageProxy, signes: Signe[], mesurer?: Mesurer) {
  const groupes = [...Map.groupBy(signes, ({ police }) => police)];
  const lire = ([cle, lettres]: [string, Signe[]]) => lireFonte(simplifier(page.commonObjs.get(cle).name ?? ""), lettres, mesurer);
  const fontes = await Promise.all(groupes.map(lire));
  return new Map(groupes.map(([cle], rang) => [cle, fontes[rang]]));
}
