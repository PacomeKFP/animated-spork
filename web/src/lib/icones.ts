import CONTACTS from "@/icones/contacts.json";
import { analyser, brut } from "@/lib/riche";

export type NomIcone = keyof typeof CONTACTS;
export const dessinDe = (nom: NomIcone) => CONTACTS[nom];
export const HAUTEUR_ICONE = 512;

const SITES: [RegExp, NomIcone][] = [
  [/linkedin\./i, "linkedin"],
  [/github\./i, "github"],
  [/gitlab\./i, "gitlab"],
  [/kaggle\./i, "kaggle"],
  [/medium\.com/i, "medium"],
  [/(^|\/\/|\.)(x|twitter)\.com/i, "x"],
  [/instagram\./i, "instagram"],
  [/youtu\.?be/i, "youtube"],
  [/orcid\.org/i, "orcid"],
  [/behance\./i, "behance"],
  [/stackoverflow\./i, "stackoverflow"],
];
const MAIL = /[\w.+-]+@[\w-]+(\.[\w-]+)+/;
const TELEPHONE = /^\+?[\d\s().-]{9,}$/;
const ADRESSE = /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i;
const LIEU = /\(\d{2,3}\)|\b\d{5}\b|,/;

const mots = (texte: string) => new Set(texte.toLowerCase().match(/\p{L}+/gu));
const dansLeNom = (texte: string, nom: string) => !!mots(texte).size && mots(texte).isSubsetOf(mots(nom));

function adresser(texte: string) {
  const mail = MAIL.exec(texte)?.[0];
  if (mail) return `mailto:${mail}`;
  if (TELEPHONE.test(texte)) return `tel:${texte.replace(/[^\d+]/g, "")}`;
  if (ADRESSE.test(texte)) return texte.startsWith("http") ? texte : `https://${texte}`;
}

function illustrer(texte: string, lien: string, nom: string): NomIcone | undefined {
  if (lien.startsWith("mailto:")) return "mail";
  if (lien.startsWith("tel:")) return "telephone";
  if (lien) return SITES.find(([motif]) => motif.test(lien))?.[1] ?? "site";
  if (/permis/i.test(texte)) return "permis";
  if (/\bans\b|^née? /i.test(texte)) return "date";
  if (dansLeNom(texte, nom)) return "linkedin";
  if (LIEU.test(texte) || (texte && texte.split(" ").length < 4 && !/\d/.test(texte))) return "lieu";
}

/** Devine l'icône et le lien d'une coordonnée à partir de son texte. */
export function reconnaitre(coordonnee: string, nom: string) {
  const texte = brut(coordonnee).trim();
  const pose = analyser(coordonnee).find(({ marques }) => marques.a)?.marques.a;
  const lien = pose ?? adresser(texte) ?? "";
  return { icone: illustrer(texte, lien, nom), lien };
}
