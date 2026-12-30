import { type CSSProperties, Fragment, type ReactNode } from "react";
import { points } from "@/lib/lettre";
import { famille, type Police } from "@/lib/polices";
import { analyser, decrire, type Marques, type Passage, RETOUR } from "@/lib/riche";

const habiller = ({ b, n, i, u, k, s, p, m }: Marques): CSSProperties => ({
  fontWeight: b === undefined ? (n === undefined ? undefined : 400) : Number(b) || 700,
  fontStyle: i === undefined ? undefined : "italic",
  textDecoration: u === undefined ? undefined : "underline",
  color: k,
  fontSize: s && points(Number(s)),
  fontFamily: p && famille(p as Police),
  wordSpacing: m && `${m}em`,
});

const enLignes = (texte: string): ReactNode =>
  texte.includes(RETOUR)
    ? texte.split(RETOUR).map((ligne, rang) => (
        <Fragment key={rang}>
          {rang > 0 && <br />}
          {ligne}
        </Fragment>
      ))
    : texte;

function Morceau({ texte, marques }: Passage): ReactNode {
  if (!Object.keys(marques).length) return enLignes(texte);
  const { a, c, e } = marques;
  const Balise = a ? "a" : e === undefined ? "span" : "sup";
  return (
    <Balise data-marques={decrire(marques)} {...(a && { href: a })} className={c === undefined ? undefined : "accent"} style={habiller(marques)}>
      {enLignes(texte)}
    </Balise>
  );
}

export default function Riche({ texte }: { texte: string }) {
  return analyser(texte).map((passage, rang) => <Morceau key={rang} {...passage} />);
}
