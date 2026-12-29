export type Bloc = { type: "titre"; contenu: string } | { type: "texte"; contenu: string } | { type: "liste"; lignes: string[] };

const TITRE = /^##\s*/;
const PUCE = /^[-•*·–]\s*/;

const annonce = (ligne: string) => /\s?:$/.test(ligne) || (ligne === ligne.toUpperCase() && /[A-Z]{4}/.test(ligne));
const etiquette = (ligne: string) => /^\p{Lu}[^:.,;!?]+\??$/u.test(ligne) && ligne.split(" ").length < 9;
const intitule = (ligne: string) => ligne.length < 70 && (annonce(ligne) || etiquette(ligne));
const nettoyer = (ligne: string) => ligne.replace(TITRE, "").replace(/\s*:$/, "");

function ajouter(blocs: Bloc[], ligne: string): Bloc[] {
  const dernier = blocs.at(-1);
  if (TITRE.test(ligne) || (intitule(ligne) && !PUCE.test(ligne))) return [...blocs, { type: "titre", contenu: nettoyer(ligne) }];
  if (!PUCE.test(ligne)) return [...blocs, { type: "texte", contenu: ligne }];
  const puce = ligne.replace(PUCE, "");
  if (dernier?.type !== "liste") return [...blocs, { type: "liste", lignes: [puce] }];
  return [...blocs.slice(0, -1), { type: "liste", lignes: [...dernier.lignes, puce] }];
}

export const decouper = (description: string) =>
  description
    .split("\n")
    .map((ligne) => ligne.trim())
    .filter((ligne) => /[\p{L}\p{N}]/u.test(ligne))
    .reduce(ajouter, []);
