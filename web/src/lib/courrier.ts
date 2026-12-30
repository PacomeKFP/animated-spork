import { type CvDocument, listerTextes } from "@/lib/cv";
import type { Contact, Offre } from "@/lib/donnees";
import { brut } from "@/lib/riche";

const COORDONNEES = [/(?:\+33|0)\s?[1-9](?:[\s.]?\d{2}){4}/, /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/, /(?:www\.)?linkedin\.com\/in\/[\w%-]+/i];

export type Courrier = { objet: string; corps: string };

function signer(cv: CvDocument) {
  const tout = listerTextes(cv).join(" \n");
  return [brut(cv.entete.nom).replace("\u2028", " "), ...COORDONNEES.map((motif) => tout.match(motif)?.[0])].filter(Boolean).join("\n");
}

const profilDe = ({ sections }: CvDocument) => (sections.find(({ id }) => id === "profil")?.elements[0]?.lignes ?? []).map(brut).join(" ");

/** Message court : une demande de contact LinkedIn accepte 300 caractères. */
export const aborder = (offre: Offre, contact?: Contact) =>
  contact && contact.genre !== "annonce" ? offre.message.replace(/^Bonjour\b/, `Bonjour ${contact.nom.split(" ")[0]}`) : offre.message;

export function rediger(offre: Offre, cv: CvDocument, contact?: Contact): Courrier {
  const personne = contact && !contact.nom.startsWith("Recrutement") ? ` ${contact.nom}` : "";
  const ville = offre.lieu.split(",")[0];
  const corps = [
    `Bonjour${personne},`,
    `Je vous écris au sujet de votre offre « ${offre.titre} »${ville ? ` à ${ville}` : ""}${offre.source ? `, vue sur ${offre.source}` : ""}.`,
    offre.profil || profilDe(cv),
    "Mon CV est en pièce jointe. Je reste disponible pour en parler au moment qui vous convient.",
    "Bien cordialement,",
    signer(cv),
  ];
  return { objet: `Candidature : ${offre.titre}, ${offre.entreprise}`, corps: corps.filter(Boolean).join("\n\n") };
}

export const adresser = (adresse: string, { objet, corps }: Courrier) =>
  `mailto:${encodeURIComponent(adresse)}?subject=${encodeURIComponent(objet)}&body=${encodeURIComponent(corps.replaceAll("\n", "\r\n"))}`;
