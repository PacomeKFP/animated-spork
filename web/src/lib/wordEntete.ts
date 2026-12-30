import { AlignmentType, ImageRun, type IRunOptions, Paragraph, TextRun } from "docx";
import { type ChampEntete, type CvDocument, RANGS, SAUT } from "@/lib/cv";
import { reconnaitre } from "@/lib/icones";
import { lettreDe } from "@/lib/mise";
import { demiPoints, enParagraphe, enWord, hexa, morceler, police, type StyleWord } from "@/lib/wordLettres";
import { type Encre, type Ligne, TAILLES, teinteDe } from "@/lib/wordTextes";

const SEPARATIONS: Record<string, string> = { trait: "  |  ", barre: " | ", point: " • ", espace: "    " };

function ecrire({ texte, role, reglage, base, after = 60 }: Ligne, style: StyleWord, { cote }: Encre) {
  const lettre = lettreDe(style, role, cote, reglage);
  const centre = style.alignement === "centre" || style.entete === "centre";
  const alignment = centre ? AlignmentType.CENTER : style.alignement === "droite" ? AlignmentType.RIGHT : AlignmentType.LEFT;
  return new Paragraph({ alignment, spacing: { after }, ...enParagraphe(lettre), children: morceler(texte, style, { ...base, ...enWord(lettre, style) }) });
}

function contacts({ entete }: CvDocument, style: StyleWord, encre: Encre) {
  const base = { font: police(style.police), size: demiPoints(TAILLES.coordonnees, style), color: teinteDe(encre.sombre) };
  const lettre = lettreDe(style, "coordonnees", encre.cote, entete.reglages?.coordonnees);
  const lignes = encre.etroite || style.contact !== "ligne" ? entete.coordonnees.map((ligne) => [ligne]) : decouper(entete.coordonnees);
  const centre = style.alignement === "centre" || style.entete === "centre" ? AlignmentType.CENTER : AlignmentType.LEFT;
  return lignes.map((ligne) => {
    const morceaux = ligne.flatMap((texte, rang) => [
      ...(rang ? [new TextRun({ ...base, ...enWord(lettre, style), text: SEPARATIONS[style.separateur] })] : []),
      ...morceler(texte, style, { ...base, ...enWord(lettre, style) }, reconnaitre(texte, entete.nom).lien || undefined),
    ]);
    return new Paragraph({ alignment: centre, spacing: { after: 30 }, ...enParagraphe(lettre), children: morceaux });
  });
}

function decouper(coordonnees: string[]) {
  const lignes: string[][] = [[]];
  for (const ligne of coordonnees.filter(Boolean))
    if (ligne === SAUT) lignes.push([]);
    else lignes.at(-1)?.push(ligne);
  return lignes;
}

function portrait(photo: string) {
  const data = Uint8Array.from(atob(photo.split(",")[1]), (lettre) => lettre.charCodeAt(0));
  return new Paragraph({ children: [new ImageRun({ type: "jpg", data, transformation: { width: 88, height: 88 } })] });
}

export function enTete(cv: CvDocument, style: StyleWord, encre: Encre) {
  const { photo, rangs = RANGS, reglages } = cv.entete;
  const { sombre, etroite } = encre;
  const premier = rangs.flat().find((champ) => champ === "titre" || champ === "nom");
  const tailles = (etroite ? [17.2, 12] : [TAILLES.grand, TAILLES.moyen]).map((taille) => demiPoints(taille, style));
  const base = (champ: ChampEntete): IRunOptions =>
    champ === "disponibilite"
      ? { font: police(style.police), size: demiPoints(TAILLES.disponibilite, style), bold: true, color: teinteDe(sombre, hexa(style.accent)) }
      : {
          font: police(style.titrage),
          bold: true,
          size: tailles[champ === premier ? 0 : 1],
          color: teinteDe(sombre, champ === premier ? hexa(style.teinte) : undefined),
        };
  const lignes = rangs.flat().flatMap((champ) => {
    if (champ === "coordonnees") return contacts(cv, style, encre);
    const texte = cv.entete[champ];
    return texte ? [ecrire({ texte, role: champ, reglage: reglages?.[champ], base: base(champ) }, style, encre)] : [];
  });
  return [...(photo ? [portrait(photo)] : []), ...lignes];
}
