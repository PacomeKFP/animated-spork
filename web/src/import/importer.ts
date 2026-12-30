import type { PDFDocumentProxy } from "pdfjs-dist";
import { attacher, lireCadres } from "@/import/attacher";
import { appliquer, enchainer, type Suivi, suivre } from "@/import/blocs";
import { ecarter, etirer, placer, rehausser } from "@/import/caler";
import { disposer, recentrer, serrer } from "@/import/contacts";
import { type Reprise, recouper } from "@/import/coupes";
import { type Carnet, ecrireEntete, ecrireSection } from "@/import/document";
import { preciser } from "@/import/encre";
import type { Etape } from "@/import/etapes";
import { descendre, type Noeud, type Poses, simplifier } from "@/import/flux";
import { cleDe } from "@/import/habiller";
import { type Ligne, mediane } from "@/import/lignes";
import { lirePoses } from "@/import/mesures";
import type { Feuillet } from "@/import/pages";
import { choisirPortrait, extraire } from "@/import/portrait";
import { type Bords, type Releve, relever } from "@/import/rassembler";
import { mesurer, rendre } from "@/import/rendu";
import { principal } from "@/import/rubriques";
import { type CvDocument, NUE } from "@/lib/cv";
import { BASE, type Gabarit, type Style } from "@/lib/styles";

const PIED = 6;

/** Largeur à ajouter aux lettres d'un passage en gras ou en italique, par rapport au texte qui l'entoure. */
function approcher(lignes: Ligne[]) {
  const ecarts = (style: "gras" | "italique") => {
    const passages = lignes.flatMap((ligne) => {
      const { ecart, ...base } = principal(ligne);
      return base[style] ? [] : ligne.morceaux.filter((morceau) => morceau[style] && morceau.police === base.police).map((morceau) => morceau.ecart - ecart);
    });
    return Math.round(mediane(passages) * 10_000) / 10_000;
  };
  return { gras: ecarts("gras"), italique: ecarts("italique") };
}

/** Dans chaque page, fin du texte et ligne d'écriture par laquelle commence la suivante. */
const couper = (feuillets: Feuillet[]) =>
  feuillets.slice(1).map(({ debut, decalage }, rang) => {
    const { fin, decalage: precedent } = feuillets[rang];
    return { bas: fin + 0.4 * (debut - fin) - precedent, haut: debut - decalage };
  });

function dimensionner({ format: { largeur, feuillets }, lignes, bords, zones: { colonne }, lieuEntete }: Releve): Gabarit {
  const large = colonne ? (colonne.cote === "gauche" ? colonne.limite : largeur - colonne.limite) : 0;
  const debut = (cote: boolean) => (colonne && (colonne.cote === "gauche") !== cote ? colonne.limite : 0);
  const encadrer = ({ gauche, droite }: Bords, x: number, l: number, pied: number): [number, number, number, number] => [0, x + l - droite, pied, gauche - x];
  const corps = encadrer(bords.corps, debut(false), largeur - large, PIED);
  const cote = colonne ? encadrer(bords.cote, debut(true), large, PIED) : corps;
  const entete = encadrer(bords[lieuEntete === "tete" ? "tete" : "corps"], 0, largeur, 0);
  return { entete, corps, cote, colonne: large, ...approcher(lignes), ...(feuillets.length > 1 && { coupes: couper(feuillets) }) };
}

function choisirStyle(releve: Releve, { cibles }: Carnet): Style {
  const { zones, decor, corps, entete, lieuEntete, chapitres, format } = releve;
  const { fonds } = decor;
  const rubrique = cibles.find(({ role }) => role === "rubrique")?.base;
  const etapes = chapitres.flatMap((chapitre) => chapitre.etapes).filter(({ dates }) => dates);
  const surtout = (test: (etape: Etape) => boolean) => etapes.filter(test).length > etapes.length / 2;
  const vives = zones.corps
    .flatMap(({ morceaux }) => morceaux)
    .filter(({ couleur, gras }) => gras && couleur !== corps.corps.couleur && couleur !== rubrique?.couleur);
  const teinte = fonds.colonne?.fond ?? fonds.bandeau?.fond ?? rubrique?.couleur ?? BASE.teinte;
  return {
    ...BASE,
    ...{ modele: "cv-importe", disposition: zones.colonne?.cote ?? "simple", entete: lieuEntete === "tete" || !zones.colonne ? "simple" : lieuEntete },
    ...{ separateur: entete.coordonnees.separateur, icones: entete.coordonnees.icones, cote: fonds.colonne ? "plein" : "aucun" },
    ...{ dates: surtout(({ surLieu }) => surLieu) ? "lieu" : "titre", parcours: surtout(({ aGauche }) => aGauche) ? "dates" : "simple", puces: "rond" },
    ...{ teinte, accent: vives[0]?.couleur ?? teinte, papier: fonds.page ?? BASE.papier },
    ...{
      police: corps.corps.police,
      titrage: rubrique?.police ?? corps.corps.police,
      gabarit: dimensionner(releve),
      unePage: format.feuillets.length < 2,
    },
  };
}

const marges = (suivis: Suivi[]) => {
  const groupes = Map.groupBy(suivis, ({ cible }) => cleDe(cible));
  const communes = new Map([...groupes].map(([cle, membres]) => [cle, Math.round(mediane(membres.map(({ lettre }) => lettre.avant ?? 0)) * 10) / 10]));
  return (cible: Suivi["cible"]) => communes.get(cleDe(cible)) ?? 0;
};

/** Remet dans le document un texte ajusté à l'écran. */
function recrire({ entete, sections }: CvDocument, { champ, rang, texte }: Reprise) {
  const [tete, id, nom] = champ.split(".");
  if (tete === "entete") return Object.assign(entete, { [id]: texte });
  const section = sections.find((essai) => essai.id === tete);
  if (section && !nom) return Object.assign(section, { titre: texte });
  const element = section?.elements.find((essai) => essai.id === id);
  if (!element) return;
  if (nom !== "lignes" && nom !== "nues") return Object.assign(element, { [nom]: texte });
  const rangs = [...element.lignes.keys()].filter((i) => element.lignes[i].startsWith(NUE) === (nom === "nues"));
  element.lignes[rangs[rang]] = nom === "nues" ? NUE + texte : texte;
}

type Atelier = { releve: Releve; cv: CvDocument; suivis: Suivi[]; flux: Noeud[]; lire: () => Promise<Poses> };

/** Règle les largeurs, les retraits et les coupures de ligne. */
async function ajusterLignes({ cv, suivis, lire }: Atelier) {
  const { separateur, dates, parcours } = cv.style;
  const [contacts, textes] = [suivis.filter(({ cible }) => cible.role === "coordonnees"), suivis.filter(({ cible }) => cible.role !== "coordonnees")];
  for (const suivi of contacts) disposer(suivi, separateur);
  let poses = await lire();
  for (const [, membres] of Map.groupBy(textes, ({ cible }) => cleDe(cible))) etirer(membres, poses);
  for (const suivi of contacts) serrer(suivi, poses);
  const aGauche = ({ cible }: Suivi) => parcours === "dates" && cible.role === "dates";
  for (const suivi of textes) if (!aGauche(suivi)) placer(suivi, poses, false);
  const cibles = suivis.map(({ cible }) => cible);
  const reprises = await rendre(appliquer(cv, suivis), (feuille) => recouper(feuille, cibles, dates === "lieu"));
  for (const reprise of reprises) recrire(cv, reprise);
  poses = await lire();
  for (const suivi of contacts) recentrer(suivi, poses);
  for (const suivi of textes)
    if (aGauche(suivi)) placer(suivi, poses, true);
    else ecarter(suivi, poses);
}

/** Étire l'en-tête jusqu'au bas de son fond, ou jusqu'au haut de la colonne colorée. */
function fermerEntete({ decor: { fonds }, zones: { colonne, tete } }: Releve, { gabarit }: Style, poses: Poses) {
  const bas = fonds.bandeau ? fonds.bandeau.y + fonds.bandeau.h : colonne?.fond && tete.length ? colonne.haut : 0;
  if (bas && gabarit) gabarit.entete[2] = Math.max(0, gabarit.entete[2] + bas - (poses.get("entete")?.bas ?? bas));
}

async function ajusterHauteurs({ releve, cv, suivis, flux, lire }: Atelier) {
  for (let tour = 0; tour < 3; tour++) {
    const poses = await lire();
    descendre(flux, poses);
    if (tour < 2) fermerEntete(releve, cv.style, poses);
  }
  const reprises = releve.zones.colonne ? [] : releve.format.feuillets.slice(1).map(({ debut }) => debut);
  simplifier(flux, marges(suivis), reprises);
  const poses = await lire();
  for (const suivi of suivis) if (suivi.cible.role === "dates") rehausser(suivi, poses);
}

/** Pose la photo, les fonds et les dessins une fois les textes en place. */
async function decorer(cv: CvDocument, { decor: { fonds, restes }, images }: Releve) {
  if (fonds.entier) cv.entete.reglages = { ...cv.entete.reglages, entete: { ...cv.entete.reglages?.entete, fond: fonds.bandeau?.fond } };
  const cadres = await rendre(cv, lireCadres);
  attacher(cv, restes, cadres);
  const [portrait, coin] = [choisirPortrait(images), cadres.find(({ nom }) => nom === "entete")];
  if (!portrait || !coin) return cv;
  const { x, y, l, h, ronde } = portrait;
  return { ...cv, entete: { ...cv.entete, photo: await extraire(portrait), cadre: { x: x - coin.x, y: y - coin.y, l, h, rond: ronde } } };
}

/** Reprend un CV en PDF : mêmes textes, mêmes places, et tout reste modifiable. */
export async function importer(document: PDFDocumentProxy, ops: typeof import("pdfjs-dist").OPS) {
  const releve = await relever(document, ops, mesurer);
  await preciser(document, releve.lignes, releve.format.feuillets);
  const carnet: Carnet = { releve, cibles: [] };
  const pris = new Set(["entete"]);
  const entete = ecrireEntete(carnet);
  const sections = releve.chapitres.map((chapitre) => ecrireSection(carnet, chapitre, pris));
  const cv: CvDocument = { entete, sections, style: choisirStyle(releve, carnet) };
  const suivis = suivre(carnet);
  const flux = enchainer(carnet, cv, suivis);
  const lire = () => rendre(appliquer(cv, suivis), (feuille) => lirePoses(feuille, carnet.cibles, cv.style.dates === "lieu"));
  const atelier: Atelier = { releve, cv, suivis, flux, lire };
  await ajusterLignes(atelier);
  await ajusterHauteurs(atelier);
  return { cv: await decorer(appliquer(cv, suivis), releve), releve, cibles: carnet.cibles };
}
