import type { Paragraphe } from "@/import/etapes";
import { type Morceau, mediane } from "@/import/lignes";
import type { Lettre } from "@/lib/lettre";
import { assembler, type Marques, RETOUR } from "@/lib/riche";

export type Lien = { x: number; y: number; l: number; h: number; adresse: string };
/** Ce qui vaut pour tout le fichier : ses liens, et s'il coupe les mots en fin de ligne. */
export type Contexte = { liens: Lien[]; cesures: boolean };
type Pose = Morceau & { y: number; lien?: string };

const SANS_CESURE = /(^|[\s(])(sous|non|ex|vice|demi|semi|mi|co|auto|porte|chef|peut|c'est|est|rendez|celui|celle|ceux|multi|e|\p{L})-$/iu;

function lier({ liens }: Contexte, { x, fin, y, taille }: Pose) {
  const [milieu, hauteur] = [(x + fin) / 2, y - taille * 0.3];
  return liens.find((lien) => milieu > lien.x && milieu < lien.x + lien.l && hauteur > lien.y - 1 && hauteur < lien.y + lien.h + 1)?.adresse;
}

const cloturer = (texte: string, cesures: boolean) => {
  if (!/\p{L}-$/u.test(texte)) return texte.endsWith("-") ? texte : `${texte} `;
  return cesures && !SANS_CESURE.test(texte) ? texte.replace(/-$/, "\u00ad") : texte;
};

/** Recolle les lignes d'un paragraphe, tirets de fin de ligne compris. */
export function joindre(paragraphe: Paragraphe, contexte: Contexte, couper = false): Pose[] {
  const poses: Pose[] = [];
  for (const { morceaux, y } of paragraphe) {
    const dernier = poses.at(-1);
    if (dernier) dernier.texte = couper ? dernier.texte + RETOUR : cloturer(dernier.texte, contexte.cesures);
    poses.push(
      ...morceaux
        .filter(({ icones }) => !icones)
        .map((morceau) => ({ ...morceau, y }))
        .map((pose) => ({ ...pose, lien: lier(contexte, pose) })),
    );
  }
  return poses;
}

const longueur = (poses: Pose[]) => poses.reduce((somme, { texte }) => somme + texte.length, 0);

const allure = ({ police, gras, demi, italique, couleur, taille }: Lettre) => [police, gras, demi, italique, couleur, taille?.toFixed(1)].join();

/** Style de base d'un texte : celui du début pour un intitulé, ailleurs celui du corps s'il y figure, sinon le plus présent. */
export function fonder(poses: Pose[], parLeDebut = false, corps?: Lettre): Lettre {
  const groupes = Map.groupBy(
    poses.filter(({ exposant }) => !exposant),
    allure,
  );
  const ranges = parLeDebut ? [...groupes.values()] : [...groupes.values()].sort((a, b) => longueur(b) - longueur(a));
  const choisis = (corps && groupes.get(allure(corps))) ?? ranges[0];
  const [{ police, gras, demi, couleur }] = choisis;
  const italique = poses.every((pose) => pose.italique);
  return { police, gras, ...(demi && { demi }), italique, couleur, taille: Math.round(mediane(choisis.map(({ taille }) => taille)) * 100) / 100 };
}

function marquer(pose: Pose, base: Lettre): Marques {
  const marques: Marques = {};
  if (pose.lien) marques.a = pose.lien;
  if (pose.exposant) return { ...marques, e: "" };
  if (pose.police !== base.police) marques.p = pose.police;
  if (Math.abs(pose.taille - (base.taille as number)) > 0.3) marques.s = String(Math.round(pose.taille * 10) / 10);
  if (pose.couleur !== base.couleur) marques.k = pose.couleur;
  if (pose.gras !== base.gras) marques[pose.gras ? "b" : "n"] = pose.demi ? "600" : "";
  if (pose.italique && !base.italique) marques.i = "";
  return marques;
}

/** Texte du CV avec les seules marques qui s'écartent du style de base ; les espaces du bord restent hors des marques. */
export function enTexte(poses: Pose[], base: Lettre) {
  const passages = poses.flatMap((pose) => {
    const [, avant, texte, apres] = /^(\s*)(.*?)(\s*)$/su.exec(pose.texte) as RegExpExecArray;
    return [avant, texte, apres].map((morceau, rang) => ({ texte: morceau, marques: rang === 1 ? marquer(pose, base) : {} }));
  });
  return assembler(passages).trim();
}
