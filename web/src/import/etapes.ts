import { contenu, type Ligne, type Morceau, memeStyle } from "@/import/lignes";
import { estAdresse, estDate } from "@/import/motifs";
import { signature } from "@/import/rubriques";

/** Lignes écrites à la suite, à recoller en un seul texte. */
export type Paragraphe = Ligne[];
export type Etape = {
  titre?: Paragraphe;
  lieu?: Paragraphe;
  dates?: Paragraphe;
  droite?: Ligne;
  surLieu: boolean;
  aGauche: boolean;
  enLigne: boolean;
  lignes: Paragraphe[];
};
type Rangee = { tete: Ligne; autres: Ligne[]; droite?: Ligne; gauche?: Ligne };
/** « marge » : abscisse du texte quand des dates ou des étiquettes se trouvent à sa gauche. */
type Zone = { corps: Morceau; bord: number; marge?: number };

const DEUX_POINTS = /:\s*$/;

function ranger(lignes: Ligne[], { bord, marge = 0 }: Zone): Rangee[] {
  const rangees: Ligne[][] = [];
  for (const ligne of lignes.toSorted((a, b) => a.y - b.y)) {
    const voisine = rangees.at(-1)?.[0];
    if (voisine && ligne.y - voisine.y < 0.35 * ligne.taille) rangees.at(-1)?.push(ligne);
    else rangees.push([ligne]);
  }
  return rangees.map((rangee) => {
    const [premiere] = rangee.sort((a, b) => a.x - b.x);
    const [gauche] = rangee.length > 1 && premiere.fin < marge - 2 ? rangee.splice(0, 1) : [];
    const [tete, ...autres] = rangee;
    const bout = autres.at(-1);
    const droite = bout && (estDate(contenu(bout)) || bout.fin > bord - 3) ? autres.pop() : undefined;
    return { tete, autres, droite, gauche };
  });
}

const premierMot = ({ morceaux: [{ texte, x, fin }] }: Ligne) => ((fin - x) * (texte.trim().split(/\s/)[0].length + 1)) / texte.length;

const estCoordonnee = (ligne: Ligne) => contenu(ligne).length < 60 && estAdresse(contenu(ligne));

/** « Anglais : courant » : une ligne de ce genre ne continue pas la précédente du même genre. */
const etiquette = (ligne: Ligne) => /^\p{Lu}[^:.]{1,28} ?: ?\S/u.test(contenu(ligne).trim());

/** Vrai quand la ligne continue la précédente : son premier mot ne tenait plus au bout. */
export function suit(avant: Ligne, ligne: Ligne, bord: number) {
  const [[premier, ...reste], dernier] = [ligne.morceaux, avant.morceaux.at(-1) as Morceau];
  const plein = avant.fin + premierMot(ligne) > bord - 0.3 * ligne.taille;
  const colle = ligne.y - avant.y < 1.8 * Math.max(avant.taille, ligne.taille);
  const alignee = ligne.x - avant.x > -4 && ligne.x - avant.x < 30;
  const nouveau = (!!reste.length && DEUX_POINTS.test(premier.texte) && !memeStyle(premier, dernier)) || (etiquette(ligne) && etiquette(avant));
  const separee = ligne.puce || nouveau || estCoordonnee(ligne) || estCoordonnee(avant);
  return !separee && plein && colle && alignee && Math.abs(avant.taille - ligne.taille) < 0.6;
}

const distingue = (morceau: Morceau, corps: Morceau) => (morceau.gras && !corps.gras) || morceau.taille > corps.taille + 0.4;
const poids = (morceaux: Morceau[]) => morceaux.reduce((somme, { texte }) => somme + texte.length, 0);

function estTitre({ tete, droite, gauche }: Rangee, corps: Morceau, suivante?: Rangee) {
  const [premier, ...reste] = tete.morceaux;
  if (!distingue(premier, corps)) return false;
  if (gauche || (droite && estDate(contenu(droite)))) return true;
  if ((reste.length && DEUX_POINTS.test(premier.texte)) || /[.;,]\s*$/.test(contenu(tete))) return false;
  if (tete.puce && (!suivante || suivante.tete.puce)) return false;
  return poids(tete.morceaux.filter((morceau) => distingue(morceau, corps))) > 0.5 * poids(tete.morceaux) && poids(tete.morceaux) < 130;
}

function poserBout(etape: Etape, bout: Ligne, surLieu: boolean) {
  if (estDate(contenu(bout)) && !etape.dates) Object.assign(etape, { dates: [bout], surLieu });
  else etape.droite ??= bout;
}

const creer = (titre?: Paragraphe): Etape => ({ titre, surLieu: false, aGauche: false, enLigne: false, lignes: [] });

/** Complète une étape avec le texte d'une rangée, son bout de ligne et sa marge. */
function completer(etape: Etape, { autres, droite, gauche }: Rangee, ouvert: Paragraphe, suite: boolean) {
  const intitule = etape.titre === ouvert;
  if (!suite && !intitule) etape.lignes.push(ouvert);
  if (autres.length) etape.enLigne = true;
  etape.lignes.push(...autres.map((autre) => [autre]));
  if (droite && !intitule && !etape.lieu) etape.lieu = etape.lignes.pop();
  if (droite) poserBout(etape, droite, !intitule);
  if (gauche) Object.assign(etape, { dates: [...(etape.dates ?? []), gauche], aGauche: true });
}

/** Regroupe les lignes d'une rubrique en étapes : intitulé, dates, lieu, puis textes. */
export function lireEtapes(lignes: Ligne[], zone: Zone): Etape[] {
  const rangees = ranger(lignes, zone);
  const titree = (rangee: Rangee, rang: number) => estTitre(rangee, zone.corps, rangees[rang + 1]);
  const datee = ({ droite, gauche, tete }: Rangee) => !!gauche || (!!droite && !tete.puce && estDate(contenu(droite)));
  const ouvre = rangees.some(titree) ? titree : datee;
  const etapes: Etape[] = [];
  let ouvert: Paragraphe = [];
  for (const [rang, rangee] of rangees.entries()) {
    const { tete } = rangee;
    const [precedente, titre] = [ouvert.at(-1), ouvert === etapes.at(-1)?.titre];
    const pareil = precedente && memeStyle(precedente.morceaux.at(-1) as Morceau, tete.morceaux[0]);
    const suite = !!precedente && suit(precedente, tete, zone.bord) && (pareil || (!titre && !ouvre(rangee, rang)));
    if (suite) ouvert.push(tete);
    else ouvert = [tete];
    if (!suite && ouvre(rangee, rang)) etapes.push(creer(ouvert));
    if (!etapes.length) etapes.push(creer());
    completer(etapes.at(-1) as Etape, rangee, ouvert, suite);
  }
  return etapes;
}

const courte = (paragraphe?: Paragraphe) => paragraphe?.length === 1 && !paragraphe[0].puce && contenu(paragraphe[0]).length < 110;

/** Le lieu est la ligne qui suit l'intitulé dans un style à part, ou seule avant une liste à puces. */
export function chercherLieux(etapes: Etape[], corps: Morceau) {
  const suivies = etapes.filter(({ titre, lieu, lignes }) => titre && !lieu && courte(lignes[0]));
  const habituelle = signature({ morceaux: [corps] } as Ligne);
  const styles = suivies
    .flatMap(({ lignes }) =>
      lignes
        .slice(0, 2)
        .filter(courte)
        .map(([ligne]) => signature(ligne)),
    )
    .filter((style) => style !== habituelle);
  const [style] = [...Map.groupBy(styles, (cle) => cle)].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
  for (const etape of suivies) {
    const rang = etape.lignes.slice(0, 2).findIndex((paragraphe) => courte(paragraphe) && signature(paragraphe[0]) === style);
    const seule = rang < 0 && !!etape.lignes[1]?.[0].puce;
    if (rang >= 0 || seule) etape.lieu = etape.lignes.splice(0, Math.max(rang, 0) + 1).flat();
  }
}
