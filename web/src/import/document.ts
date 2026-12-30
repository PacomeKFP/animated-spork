import type { Etape, Paragraphe } from "@/import/etapes";
import { contenu, type Ligne } from "@/import/lignes";
import { enCapitales } from "@/import/motifs";
import type { Chapitre, Releve } from "@/import/rassembler";
import { enTexte, fonder, joindre } from "@/import/textes";
import { type ChampEntete, creerElement, type Element, type Entete, type Forme, NUE, SAUT, type Section } from "@/lib/cv";
import type { Lettre, Role } from "@/lib/lettre";
import { RETOUR } from "@/lib/riche";

/** Un texte du CV et les lignes du fichier d'où il vient, pour l'habiller puis le caler. */
export type Cible = { champ: string; role: Role; cote: boolean; base: Lettre; paragraphes: Paragraphe[] };
export type Carnet = { releve: Releve; cibles: Cible[] };
type Note = Pick<Cible, "champ" | "role" | "cote"> & { corps?: Lettre; couper?: boolean };

const IDENTIFIANTS: [RegExp, string][] = [
  [/profil|propos|r[ée]sum|accroche|objectif|summary|about/i, "profil"],
  [/exp[ée]rience|parcours pro|employment/i, "experiences"],
  [/projet|project|r[ée]alisation/i, "projets"],
  [/formation|[ée]tude|dipl[ôo]me|education|cursus/i, "formation"],
  [/certif/i, "certifications"],
  [/langue|language/i, "langues"],
  [/atout|qualit|soft|savoir.?[êe]tre/i, "atouts"],
  [/comp[ée]tence|skill|outil|logiciel|informatique|savoir/i, "competences"],
  [/int[ée]r[êe]t|loisir|hobb/i, "interets"],
  [/contact|coordonn/i, "contact"],
];
const PETITS_MOTS = /^(de|des|du|la|le|les|et|en|au|aux|sur|mes|ma|mon|my|of|and|un|une|vie|pro)$/i;

function identifier(titre: string, pris: Set<string>) {
  const simple = titre
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .slice(0, 20);
  const nom = IDENTIFIANTS.find(([motif]) => motif.test(titre))?.[1] ?? (simple || "rubrique");
  const libre = [nom, ...Array.from({ length: 20 }, (_, rang) => `${nom}-${rang + 2}`)].find((essai) => !pris.has(essai)) as string;
  pris.add(libre);
  return libre;
}

/** Un titre en capitales est gardé en minuscules, les capitales deviennent un réglage. */
const adoucir = (texte: string) =>
  texte
    .split(" ")
    .map((mot, rang) => (mot.length < 4 && !PETITS_MOTS.test(mot) ? mot : rang ? mot.toLowerCase() : mot[0] + mot.slice(1).toLowerCase()))
    .join(" ");

/** Écrit un ou plusieurs paragraphes dans un même style et retient leur origine. */
function noter({ releve, cibles }: Carnet, { corps, couper, ...note }: Note, paragraphes: Paragraphe[]): string[] {
  if (!paragraphes.length) return [];
  const poses = paragraphes.map((paragraphe) => joindre(paragraphe, releve.contexte, couper));
  const base = fonder(poses.flat(), note.role === "intitule", corps);
  cibles.push({ ...note, base, paragraphes });
  return poses.map((morceaux) => enTexte(morceaux, base));
}

const avecPuce = ([ligne]: Paragraphe) => !!ligne.puce;

function ecrireLignes(carnet: Carnet, { lignes }: Etape, note: Omit<Note, "role">, puces: boolean) {
  const corps = carnet.releve.corps[note.cote ? "cote" : "corps"];
  if (!puces) return noter(carnet, { ...note, champ: `${note.champ}.lignes`, role: "texte", corps }, lignes);
  const [listees, nues] = [lignes.filter(avecPuce), lignes.filter((paragraphe) => !avecPuce(paragraphe))];
  const textes = new Map([
    ...noter(carnet, { ...note, champ: `${note.champ}.lignes`, role: "puces", corps }, listees).map((texte, rang) => [listees[rang], texte] as const),
    ...noter(carnet, { ...note, champ: `${note.champ}.nues`, role: "texte", corps }, nues).map((texte, rang) => [nues[rang], NUE + texte] as const),
  ]);
  return lignes.map((paragraphe) => textes.get(paragraphe) as string);
}

function ecrireEtape(carnet: Carnet, etape: Etape, champ: string, cote: boolean, puces: boolean): Element {
  const un = (nom: string, role: Role, paragraphe?: Paragraphe, couper = false) =>
    noter(carnet, { champ: `${champ}.${nom}`, role, cote, couper }, paragraphe ? [paragraphe] : [])[0] ?? "";
  const element = creerElement({ id: champ.split(".")[1], titre: un("titre", "intitule", etape.titre), lieu: un("lieu", "lieu", etape.lieu, true) });
  element.dates = un("dates", "dates", etape.dates, true);
  if (etape.droite) element.droite = un("droite", "dates", [etape.droite]);
  element.lignes = ecrireLignes(carnet, etape, { champ, cote }, puces);
  return element;
}

function choisirForme(etapes: Etape[]): Forme {
  const puces = etapes.some(({ lignes }) => lignes.some(avecPuce));
  if (!etapes.some(({ titre }) => titre)) return puces ? "liste" : "texte";
  return puces || etapes.some(({ dates, lieu }) => dates || lieu) ? "parcours" : "notions";
}

export function ecrireSection(carnet: Carnet, { titre, lieu, etapes, debuts }: Chapitre, pris: Set<string>): Section {
  const [id, cote] = [identifier(titre?.map(contenu).join(" ") ?? "", pris), lieu === "cote"];
  const forme = choisirForme(etapes);
  const place = lieu === "suite" ? "large" : lieu;
  const [nom = ""] = noter(carnet, { champ: `${id}.titre`, role: "rubrique", cote }, titre ? [titre] : []);
  const elements = etapes.map((etape, rang) => ecrireEtape(carnet, etape, `${id}.${id}-${rang}`, cote, forme === "liste" || forme === "parcours"));
  const colonnes = debuts.length || (etapes.length === 1 && etapes[0].enLigne ? 0 : undefined);
  const bornes = [carnet.releve.bords[lieu].gauche, ...debuts.slice(1)];
  const grille = debuts.length ? bornes.slice(1).map((borne, rang) => borne - bornes[rang]) : undefined;
  return { id, titre: enCapitales(nom) ? adoucir(nom) : nom, forme, place, visible: true, elements, colonnes, grille };
}

/** Champs de l'en-tête, de haut en bas. */
function classer(hauteurs: Partial<Record<ChampEntete, number>>): ChampEntete[][] {
  const poses = (Object.entries(hauteurs) as [ChampEntete, number | undefined][]).filter(([, y]) => y !== undefined);
  return poses.sort((a, b) => (a[1] as number) - (b[1] as number)).map(([champ]) => [champ]);
}

/** En-tête, avec ses lignes dans l'ordre où elles se suivent sur la page. */
export function ecrireEntete(carnet: Carnet): Entete {
  const { nom, titre, complements, coordonnees } = carnet.releve.entete;
  const cote = carnet.releve.lieuEntete === "cote";
  const extras = complements.flat();
  const un = (champ: "nom" | "titre" | "disponibilite", paragraphe: Ligne[] = [], couper = false) =>
    noter(carnet, { champ: `entete.${champ}`, role: champ, cote, couper }, paragraphe.length ? [paragraphe] : [])[0] ?? "";
  const seules = coordonnees.rangees.flat().map((ligne) => [ligne]);
  const textes = noter(carnet, { champ: "entete.coordonnees", role: "coordonnees", cote }, seules);
  return {
    nom: un("nom", nom),
    titre: un("titre", titre).replaceAll(RETOUR, " "),
    disponibilite: un("disponibilite", extras, true),
    coordonnees: coordonnees.rangees.flatMap((rangee, rang) => [...(rang ? [SAUT] : []), ...textes.splice(0, rangee.length)]),
    photo: "",
    rangs: classer({ nom: nom?.[0].y, titre: titre?.[0].y, disponibilite: extras[0]?.y, coordonnees: coordonnees.rangees[0]?.[0].y }),
  };
}
