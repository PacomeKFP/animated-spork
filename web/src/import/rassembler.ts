import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";
import { chercherColonnes, chercherMarge, croiser, separer } from "@/import/colonnes";
import { type EnTete, lireEnTete } from "@/import/entete";
import { chercherLieux, type Etape, lireEtapes } from "@/import/etapes";
import { type Decor, trier } from "@/import/formes";
import { type Ligne, type Morceau, releverLignes } from "@/import/lignes";
import { appliquer, encadrer, type Matrice } from "@/import/matrices";
import { LARGEUR_A4, type Vignette } from "@/import/plume";
import { lireFontes, type Mesurer } from "@/import/polices";
import { decouper, type Rubrique } from "@/import/rubriques";
import type { Contexte, Lien } from "@/import/textes";
import { lireTraces } from "@/import/traces";
import { type Format, repartir, type Zones } from "@/import/zones";

export type Bords = { gauche: number; droite: number };
export type Portrait = Vignette & { page: PDFPageProxy };
export type Lieu = "corps" | "cote" | "suite";
export type Chapitre = { titre?: Ligne[]; lieu: Lieu; etapes: Etape[]; debuts: number[] };
/** Tout ce que le fichier contient, rangé mais pas encore écrit comme un CV de la plateforme. */
export type Releve = {
  format: Format;
  lignes: Ligne[];
  contexte: Contexte;
  zones: Zones;
  corps: Record<Lieu, Morceau>;
  bords: Record<Lieu | "tete", Bords>;
  entete: EnTete;
  lieuEntete: Lieu | "tete";
  chapitres: Chapitre[];
  decor: Decor;
  images: Portrait[];
};

async function lireLiens(page: PDFPageProxy): Promise<Lien[]> {
  const { transform } = page.getViewport({ scale: LARGEUR_A4 / page.view[2] });
  const annotations: { url?: string; unsafeUrl?: string; rect: number[] }[] = await page.getAnnotations();
  return annotations.flatMap(({ url, unsafeUrl, rect: [x1, y1, x2, y2] }) => {
    const adresse = url ?? unsafeUrl;
    return adresse ? [{ ...encadrer([appliquer(transform as Matrice, x1, y1), appliquer(transform as Matrice, x2, y2)]), adresse }] : [];
  });
}

/** Style de texte le plus présent, en nombre de lettres. */
function habituel(lignes: Ligne[]): Morceau {
  const groupes = Map.groupBy(
    lignes.flatMap(({ morceaux }) => morceaux).filter(({ icones }) => !icones),
    ({ police, gras, italique, taille, couleur }) => [police, gras, italique, taille.toFixed(1), couleur].join(),
  );
  const poids = (morceaux: Morceau[]) => morceaux.reduce((somme, { texte }) => somme + texte.length, 0);
  return [...groupes.values()].sort((a, b) => poids(b) - poids(a))[0]?.[0];
}

/** Le bord où s'arrêtent le plus de lignes, parmi celles qui vont presque le plus loin. */
function bordCommun(places: number[], extreme: number) {
  const voisines = (place: number) => places.filter((autre) => Math.abs(autre - place) < 0.7).length;
  const [elue] = places.filter((place) => Math.abs(place - extreme) < 12).sort((a, b) => voisines(b) - voisines(a));
  return voisines(elue) > 2 ? elue : extreme;
}

const border = (lignes: Ligne[]) => {
  const [debuts, fins] = [lignes.map(({ x }) => x), lignes.map(({ fin }) => fin)];
  return { gauche: bordCommun(debuts, Math.min(...debuts)), droite: bordCommun(fins, Math.max(...fins)) };
};
/** Une colonne colorée a la même marge des deux côtés, même si aucun texte ne va jusqu'au bout. */
function borderColonne({ cote, colonne }: Zones): Bords {
  const { gauche, droite } = border(cote);
  const fond = colonne?.fond;
  return { gauche, droite: fond ? Math.max(droite, Math.min(2 * fond.x + fond.l - gauche, fond.x + fond.l)) : droite };
}

/** L'en-tête va d'une marge à l'autre de la page, même si son texte est court ou centré. */
function borderEntete({ tete }: Zones, bords: Record<Lieu, Bords>, { largeur }: Format): Bords {
  const connus = [border(tete), ...Object.values(bords)].filter(({ gauche }) => Number.isFinite(gauche));
  const [gauche, droite] = [Math.min(...connus.map((bord) => bord.gauche)), Math.max(...connus.map((bord) => bord.droite))];
  const marge = Math.min(gauche, largeur - droite);
  return Math.abs(gauche + droite - largeur) < 16 ? { gauche: marge, droite: largeur - marge } : { gauche, droite };
}

const LIEUX: Lieu[] = ["corps", "cote", "suite"];

const parLieu = <T>(faire: (lieu: Lieu) => T) => Object.fromEntries(LIEUX.map((lieu) => [lieu, faire(lieu)])) as Record<Lieu, T>;
type Decoupes = Record<Lieu, ReturnType<typeof decouper>>;

/** Sans fond de couleur, ce qui précède les deux colonnes forme l'en-tête de toute la page. */
function remonter(zones: Zones, { corps, cote }: Decoupes): Zones {
  const avant = [...corps.avant, ...cote.avant];
  const titres = [corps, cote].flatMap(({ rubriques }) => rubriques[0]?.titre?.[0].y ?? []);
  const dessous = titres.length === 2 && avant.every(({ y }) => y < Math.min(...titres));
  if (!zones.colonne || zones.colonne.fond || zones.tete.length || !avant.length || !dessous) return zones;
  const garder = (lignes: Ligne[]) => lignes.filter((ligne) => !avant.includes(ligne));
  return { ...zones, tete: avant, corps: garder(zones.corps), cote: garder(zones.cote) };
}

/** L'en-tête est au-dessus des colonnes, ou au début de celle qui porte le nom. */
function choisirEntete(tete: Ligne[], decoupes: Decoupes): { lieuEntete: Lieu | "tete"; hautes: Ligne[] } {
  if (tete.length) return { lieuEntete: "tete", hautes: tete };
  const plusGrande = (lieu: Lieu) => Math.max(0, ...decoupes[lieu].avant.map(({ taille }) => taille));
  const lieuEntete = plusGrande("cote") > plusGrande("corps") ? "cote" : "corps";
  return { lieuEntete, hautes: decoupes[lieuEntete].avant };
}

type Zone = { corps: Morceau; bord: number };

function lireChapitre(lieu: Lieu, { titre, lignes }: Rubrique, zone: Zone): Chapitre {
  const marge = chercherMarge(lignes);
  if (marge) return { titre, lieu, debuts: [], etapes: lireEtapes(lignes, { ...zone, marge }) };
  const debuts = chercherColonnes(lignes);
  const colonnes = separer(lignes, debuts).map((colonne, rang) => lireEtapes(colonne, { ...zone, bord: debuts[rang + 1] ?? zone.bord }));
  return { titre, lieu, debuts, etapes: debuts.length ? croiser(colonnes) : lireEtapes(lignes, zone) };
}

/** Rubriques d'une zone ; des lignes sans titre en forment une première. */
function lireChapitres(lieu: Lieu, { avant, rubriques }: Decoupes[Lieu], zone: Zone, enTete: boolean) {
  const toutes = avant.length && !enTete ? [{ lignes: avant }, ...rubriques] : rubriques;
  const chapitres = toutes.map((rubrique) => lireChapitre(lieu, rubrique, zone));
  const etapes = chapitres.flatMap((chapitre) => chapitre.etapes);
  if (etapes.length) chercherLieux(etapes, zone.corps);
  return chapitres;
}

type Ops = typeof import("pdfjs-dist").OPS;
const PAGES = 3;
const descendre = <T extends { y: number }>(elements: T[], decalage: number) => elements.map((element) => ({ ...element, y: element.y + decalage }));

/** Lit une page et la pose sous les précédentes. */
async function lirePage(document: PDFDocumentProxy, rang: number, ops: Ops, mesurer?: Mesurer) {
  const page = await document.getPage(rang + 1);
  const hauteur = (page.view[3] * LARGEUR_A4) / page.view[2];
  const { signes, formes, images } = await lireTraces(page, ops, rang * hauteur);
  const lignes = releverLignes(signes, await lireFontes(page, signes, mesurer));
  return { page, hauteur, formes, images: images.map((image) => ({ ...image, page })), lignes, liens: descendre(await lireLiens(page), rang * hauteur) };
}

async function lirePages(document: PDFDocumentProxy, ops: Ops, mesurer?: Mesurer) {
  const lues = await Promise.all(Array.from({ length: Math.min(PAGES, document.numPages) }, (_, rang) => lirePage(document, rang, ops, mesurer)));
  const pages = lues.filter(({ lignes }) => lignes.length);
  const { info } = (await document.getMetadata()) as { info: { Producer?: string } };
  const [{ hauteur }] = pages;
  return {
    format: { largeur: LARGEUR_A4, page: hauteur, hauteur: hauteur * pages.length },
    lignes: pages.flatMap(({ lignes }) => lignes),
    formes: pages.flatMap(({ formes }) => formes),
    images: pages.flatMap(({ images }) => images),
    contexte: { liens: pages.flatMap(({ liens }) => liens), cesures: /tex/i.test(info.Producer ?? "") },
  };
}

/** Relève un CV en PDF : textes, structure et formes. */
export async function relever(document: PDFDocumentProxy, ops: Ops, mesurer?: Mesurer): Promise<Releve> {
  const { formes, ...lue } = await lirePages(document, ops, mesurer);
  const { lignes, format } = lue;
  const brutes = repartir(lignes, formes, format);
  const zones = remonter(
    brutes,
    parLieu((lieu) => decouper(brutes[lieu])),
  );
  const decoupes = parLieu((lieu) => decouper(zones[lieu]));
  const { lieuEntete, hautes } = choisirEntete(zones.tete, decoupes);
  const titres = LIEUX.flatMap((lieu) => decoupes[lieu].rubriques.flatMap(({ titre }) => titre ?? []));
  const [corps, marges] = [parLieu((lieu) => habituel(zones[lieu])), parLieu((lieu) => (lieu === "cote" ? borderColonne(zones) : border(zones[lieu])))];
  const bords = { ...marges, tete: borderEntete(zones, marges, format) };
  const largeurDe = (ligne: Ligne) => {
    const { gauche, droite } = bords[hautes.includes(ligne) ? lieuEntete : (LIEUX.find((lieu) => zones[lieu].includes(ligne)) ?? "corps")];
    return droite - gauche;
  };
  const decor = trier(formes, { lignes, titres, entete: hautes, largeurDe }, zones.colonne, format);
  const chapitres = LIEUX.flatMap((lieu) => lireChapitres(lieu, decoupes[lieu], { corps: corps[lieu], bord: bords[lieu].droite }, lieu === lieuEntete));
  return { ...lue, zones, corps, bords, entete: lireEnTete(hautes, lignes), lieuEntete, chapitres, decor };
}
