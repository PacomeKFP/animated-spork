import { Fragment, type ReactNode } from "react";

const RESULTAT = /^Résultat : /;
const BALISE = /<([biuc])>(.*?)<\/\1>/s;
const RENDUS = {
  b: (contenu: ReactNode) => <strong>{contenu}</strong>,
  i: (contenu: ReactNode) => <em>{contenu}</em>,
  u: (contenu: ReactNode) => <u>{contenu}</u>,
  c: (contenu: ReactNode) => <mark>{contenu}</mark>,
};

const lire = (texte: string): ReactNode => {
  const trouve = BALISE.exec(texte);
  if (!trouve) return texte;
  const suite = trouve.index + trouve[0].length;
  return (
    <Fragment>
      {texte.slice(0, trouve.index)}
      {RENDUS[trouve[1] as keyof typeof RENDUS](lire(trouve[2]))}
      {lire(texte.slice(suite))}
    </Fragment>
  );
};

export default function Riche({ texte }: { texte: string }) {
  return lire(texte.replace(RESULTAT, "<b>Résultat :</b> "));
}
