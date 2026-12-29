const EQUIVALENTS: Record<string, string> = { B: "b", STRONG: "b", I: "i", EM: "i", U: "u", MARK: "c", FONT: "c" };

export function relire(noeud: Node): string {
  if (noeud instanceof Text) return noeud.data;
  const contenu = [...noeud.childNodes].map(relire).join("");
  const balise = EQUIVALENTS[noeud.nodeName];
  if (noeud.nodeName === "BR") return " ";
  return balise && contenu.trim() ? `<${balise}>${contenu}</${balise}>` : contenu;
}

export const propre = (texte: string) => texte.replace(/[\s\u200b]+/g, " ").trim();
export const brut = (texte: string) => texte.replace(/<\/?[biuc]>/g, "");
