import type { CSSProperties, ReactNode } from "react";
import { points } from "@/lib/lettre";
import { famille, type Police } from "@/lib/polices";
import { analyser, decrire, type Marques, type Passage } from "@/lib/riche";

const habiller = ({ b, n, i, u, k, s, p }: Marques): CSSProperties => ({
  fontWeight: b === undefined ? (n === undefined ? undefined : 400) : 700,
  fontStyle: i === undefined ? undefined : "italic",
  textDecoration: u === undefined ? undefined : "underline",
  color: k,
  fontSize: s && points(Number(s)),
  fontFamily: p && famille(p as Police),
});

function Morceau({ texte, marques }: Passage): ReactNode {
  if (!Object.keys(marques).length) return texte;
  const { a, c, e } = marques;
  const Balise = a ? "a" : e === undefined ? "span" : "sup";
  return (
    <Balise data-marques={decrire(marques)} {...(a && { href: a })} className={c === undefined ? undefined : "accent"} style={habiller(marques)}>
      {texte}
    </Balise>
  );
}

export default function Riche({ texte }: { texte: string }) {
  return analyser(texte).map((passage, rang) => <Morceau key={rang} {...passage} />);
}
