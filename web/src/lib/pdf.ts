import type { PDFDocument, PDFFont, PDFOperator, PDFPage, RGB } from "pdf-lib";
import { adresse, type Graisse, type Police } from "@/lib/polices";
import {
  type Boite,
  type Couleur,
  type Dessin,
  type Image,
  type Lien,
  type Mot,
  releverBoites,
  releverDessins,
  releverImages,
  releverLiens,
  releverMots,
  releverTraces,
} from "@/lib/releve";
import type { Coupe } from "@/lib/styles";

type Bibliotheque = typeof import("pdf-lib");
type Outils = { pdf: PDFDocument; outil: Bibliotheque; polices: Record<string, PDFFont> };
type Tranche = { debut: number; fin: number; marge: number; derniere: boolean };

const LARGEUR = 794;
const PAGE = { l: 595.28, h: 841.89 };
const ECHELLE = PAGE.l / LARGEUR;
const HAUTEUR = PAGE.h / ECHELLE;
const MARGE = 45;
const nommer = ({ police, graisse }: { police: Police; graisse: Graisse }) => `${police}/${graisse}`;

async function preparer(mots: Mot[]): Promise<Outils> {
  const [outil, { default: fontkit }] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);
  const pdf = await outil.PDFDocument.create();
  pdf.registerFontkit(fontkit);
  const charger = async (nom: string) => {
    const [police, graisse] = nom.split("/") as [Police, Graisse];
    const reponse = await fetch(adresse(police, graisse));
    return [nom, await pdf.embedFont(await reponse.arrayBuffer(), { subset: true, features: { liga: false } })];
  };
  return { pdf, outil, polices: Object.fromEntries(await Promise.all([...new Set(mots.map(nommer))].map(charger))) };
}

/** Fin d'une page : la ligne qui la dépasse passe entière sur la suivante. */
function finir(mots: Mot[], debut: number, limite: number) {
  let fin = limite;
  const traverse = ({ haut, bas }: Mot) => haut < fin && bas > fin;
  for (let ligne = mots.find(traverse); ligne; ligne = mots.find(traverse)) fin = ligne.haut;
  return fin > debut ? fin : limite;
}

/** Un CV importé de plusieurs pages reprend leurs marges ; ailleurs, la même marge sépare le haut et le bas de chaque page. */
function decouper(mots: Mot[], total: number, coupes: Coupe[]) {
  const tranches: Tranche[] = [];
  let [debut, marge] = [0, 0];
  while (!tranches.length || mots.some(({ haut }) => haut >= debut - 1)) {
    const coupe = coupes[tranches.length];
    const pied = total - debut > HAUTEUR - marge + 1 ? HAUTEUR - MARGE / 2 : HAUTEUR;
    const fin = finir(mots, debut, Math.min(debut - marge + (coupe ? coupe.bas / ECHELLE : pied), total));
    const suite = mots.filter(({ haut }) => haut >= fin - 1).map(({ y }) => y);
    tranches.push({ debut, fin, marge, derniere: !suite.length });
    marge = coupe && suite.length ? coupe.haut / ECHELLE - Math.min(...suite) + fin : MARGE;
    debut = fin;
  }
  return tranches;
}

const encre = ({ rgb }: Bibliotheque, [r, v, b]: Couleur): RGB => rgb(r, v, b);

function contour(l: number, h: number, r: number) {
  const arc = (x: number, y: number) => `a${r},${r} 0 0 1 ${x},${y}`;
  return `M${r},0h${l - 2 * r}${arc(r, r)}v${h - 2 * r}${arc(-r, r)}h${2 * r - l}${arc(-r, -r)}v${2 * r - h}${arc(r, -r)}z`;
}

function peindre(
  page: PDFPage,
  { outil }: Outils,
  { debut, fin, marge, derniere }: Tranche,
  total: number,
  { x, y, l, h, couleur, rayon = 0, trait = 0, sommets }: Boite,
) {
  const haut = Math.max(y, debut);
  const bas = Math.min(y + h, fin);
  if (bas <= haut) return;
  const color = encre(outil, couleur);
  const pose = { x: x * ECHELLE, y: PAGE.h - (y - debut + marge) * ECHELLE, scale: ECHELLE };
  if (sommets) return page.drawSvgPath(`M${sommets.map(([a, b]) => `${(a * l) / 100},${(b * h) / 100}`).join("L")}z`, { ...pose, color });
  if (trait) {
    const milieu = { ...pose, x: (x + trait / 2) * ECHELLE, y: pose.y - (trait / 2) * ECHELLE };
    return page.drawSvgPath(contour(l - trait, h - trait, rayon - trait / 2), { ...milieu, borderColor: color, borderWidth: trait, borderOpacity: couleur[3] });
  }
  if (rayon > 0.4) return page.drawSvgPath(contour(l, h, rayon), { ...pose, color, opacity: couleur[3] });
  const sommet = y < debut ? 0 : haut - debut + marge;
  const pied = y + h > fin || (derniere && y + h >= total - 2) ? HAUTEUR : bas - debut + marge;
  page.drawRectangle({ x: pose.x, y: PAGE.h - pied * ECHELLE, width: l * ECHELLE, height: (pied - sommet) * ECHELLE, color, opacity: couleur[3] });
}

function ecrireMot(page: PDFPage, { outil, polices }: Outils, { debut, marge }: Tranche, mot: Mot) {
  const place = { x: mot.x * ECHELLE, y: PAGE.h - (mot.y - debut + marge) * ECHELLE };
  const [r, v, b] = mot.couleur;
  const contour = [outil.setTextRenderingMode(2), outil.setLineWidth((mot.taille * ECHELLE) / 28), outil.setStrokingRgbColor(r, v, b)];
  page.pushOperators(outil.pushGraphicsState(), outil.setCharacterSpacing(mot.approche * ECHELLE), ...(mot.epaissi ? contour : []));
  page.drawText(`${mot.texte} `, { ...place, size: mot.taille * ECHELLE, font: polices[nommer(mot)], color: encre(outil, mot.couleur) });
  page.pushOperators(outil.popGraphicsState());
}

function tracer(page: PDFPage, { outil }: Outils, { debut, marge }: Tranche, { x, y, echelle, trace, couleur, bord, epais }: Dessin) {
  const place = { x: x * ECHELLE, y: PAGE.h - (y - debut + marge) * ECHELLE, scale: echelle * ECHELLE };
  page.drawSvgPath(trace, { ...place, color: couleur && encre(outil, couleur), borderColor: bord && encre(outil, bord), borderWidth: epais });
}

function lier(page: PDFPage, { pdf, outil }: Outils, { debut, marge }: Tranche, { x, y, l, h, adresse: cible }: Lien) {
  const haut = PAGE.h - (y - debut + marge) * ECHELLE;
  const cadre = [x * ECHELLE, haut - h * ECHELLE, (x + l) * ECHELLE, haut];
  const action = { Type: "Action", S: "URI", URI: outil.PDFString.of(cible) };
  page.node.addAnnot(pdf.context.register(pdf.context.obj({ Type: "Annot", Subtype: "Link", Rect: cadre, Border: [0, 0, 0], A: action })));
}

function detourer({ moveTo, appendBezierCurve, clip, endPath, closePath }: Bibliotheque, x: number, y: number, cote: number): PDFOperator[] {
  const r = cote / 2;
  const [cx, cy, k] = [x + r, y + r, r * 0.5523];
  const quarts = [
    [cx + r, cy + k, cx + k, cy + r, cx, cy + r],
    [cx - k, cy + r, cx - r, cy + k, cx - r, cy],
    [cx - r, cy - k, cx - k, cy - r, cx, cy - r],
    [cx + k, cy - r, cx + r, cy - k, cx + r, cy],
  ] as [number, number, number, number, number, number][];
  return [moveTo(cx + r, cy), ...quarts.map((quart) => appendBezierCurve(...quart)), closePath(), clip(), endPath()];
}

async function poserImage(page: PDFPage, { pdf, outil }: Outils, { x, y, l, h, source, rayon }: Image) {
  const image = await pdf.embedJpg(source);
  const place = { x: x * ECHELLE, y: PAGE.h - (y + h) * ECHELLE, width: l * ECHELLE, height: h * ECHELLE };
  page.pushOperators(outil.pushGraphicsState());
  if (rayon > l / 4) page.pushOperators(...detourer(outil, place.x, place.y, place.width));
  page.drawImage(image, place);
  page.pushOperators(outil.popGraphicsState());
}

const relever = (feuille: HTMLElement) => ({
  mots: releverMots(feuille),
  boites: releverBoites(feuille),
  traces: releverTraces(feuille),
  dessins: releverDessins(feuille),
  liens: releverLiens(feuille),
});

/** Une page se peint du fond vers le texte : aplats, dessins, traits, mots, icônes, liens. */
function remplir(outils: Outils, tranche: Tranche, total: number, { mots, boites, traces, dessins, liens }: ReturnType<typeof relever>) {
  const page = outils.pdf.addPage([PAGE.l, PAGE.h]);
  const dedans = ({ y }: { y: number }) => y >= tranche.debut - 1 && y < tranche.fin;
  const entier = ({ haut, bas }: Mot) => haut >= tranche.debut - 1 && bas <= tranche.fin + 1;
  for (const boite of boites.filter(({ fond }) => fond)) peindre(page, outils, tranche, total, boite);
  for (const trace of traces.filter(dedans)) tracer(page, outils, tranche, trace);
  for (const boite of boites.filter(({ fond }) => !fond)) peindre(page, outils, tranche, total, boite);
  for (const mot of mots.filter(entier)) ecrireMot(page, outils, tranche, mot);
  for (const dessin of dessins.filter(dedans)) tracer(page, outils, tranche, dessin);
  for (const lien of liens.filter(dedans)) lier(page, outils, tranche, lien);
}

async function dessiner(feuille: HTMLElement) {
  const total = feuille.getBoundingClientRect().height;
  const contenu = relever(feuille);
  const outils = await preparer(contenu.mots);
  for (const tranche of decouper(contenu.mots, total, JSON.parse(feuille.dataset.coupes ?? "[]"))) remplir(outils, tranche, total, contenu);
  for (const image of releverImages(feuille)) await poserImage(outils.pdf.getPage(0), outils, image);
  return outils.pdf;
}

export async function creerPdf(feuille: HTMLElement, { titre, auteur }: { titre: string; auteur: string }) {
  const atelier = document.createElement("div");
  atelier.className = "atelier";
  atelier.append(feuille.cloneNode(true));
  document.body.append(atelier);
  try {
    await document.fonts.ready;
    const pdf = await dessiner(atelier.firstElementChild as HTMLElement);
    pdf.setTitle(titre);
    pdf.setAuthor(auteur);
    pdf.setLanguage("fr-FR");
    return new Blob([(await pdf.save()) as BlobPart], { type: "application/pdf" });
  } finally {
    atelier.remove();
  }
}
