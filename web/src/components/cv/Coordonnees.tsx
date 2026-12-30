import { Fragment, type ReactNode, useContext } from "react";
import Icone from "@/components/cv/Icone";
import Riche from "@/components/cv/Riche";
import Texte, { type Suite } from "@/components/cv/Texte";
import { type Entete, SAUT } from "@/lib/cv";
import type { Recette } from "@/lib/edition";
import { reconnaitre } from "@/lib/icones";
import { enCss } from "@/lib/lettre";
import { useMise } from "@/lib/mise";
import { Redaction, viser } from "@/lib/redaction";
import { FIN } from "@/lib/selection";

const SIGNES: Record<string, string> = { barre: "|", point: "•" };
const nommer = (rang: number) => `entete.coordonnees.${rang}`;
const surListe =
  (agir: (liste: string[]) => void): Recette =>
  ({ entete }) =>
    agir(entete.coordonnees);

const enchainer = (rang: number): Suite => ({
  couper: (avant, apres) =>
    surListe((liste) => {
      liste.splice(rang, 1, avant, apres);
      viser({ champ: nommer(rang + 1), debut: 0 });
    }),
  fusionner: () =>
    surListe((liste) => {
      liste.splice(liste[rang - 1] === SAUT ? rang - 1 : rang, 1);
      viser({ champ: nommer(Math.max(rang - 1, 0)), debut: FIN });
    }),
});

function Ecrit({ ligne, rang, lien }: { ligne: string; rang: number; lien: string }) {
  const redige = useContext(Redaction);
  if (!redige && lien && !ligne.includes("<a ")) return <a href={lien}>{<Riche texte={ligne} />}</a>;
  const ecrire = (texte: string) => surListe((liste) => liste.splice(rang, 1, ...(texte ? [texte] : [])));
  return <Texte champ={nommer(rang)} sorte="coordonnees" valeur={ligne} invite="Coordonnée" suite={enchainer(rang)} ecrire={ecrire} />;
}

function Coordonnee({ ligne, rang, nom }: { ligne: string; rang: number; nom: string }) {
  const { style } = useMise();
  const { icone, lien } = reconnaitre(ligne, nom);
  return (
    <span className="coordonnee">
      {style.icones && icone && <Icone nom={icone} />}
      <Ecrit ligne={ligne} rang={rang} lien={lien} />
    </span>
  );
}

const relier = (signe: string | undefined, precedente?: string): ReactNode =>
  signe && precedente !== undefined && precedente !== SAUT ? <i className="separation"> {signe} </i> : null;

export default function Coordonnees({ entete: { coordonnees, nom, reglages } }: { entete: Entete }) {
  const redige = useContext(Redaction);
  const { style, lettre } = useMise();
  const visibles = coordonnees.map((ligne, rang) => ({ ligne, rang })).filter(({ ligne }) => redige || ligne);
  return (
    <address className="coordonnees" style={enCss(lettre("coordonnees", reglages?.coordonnees))}>
      {visibles.map(({ ligne, rang }, position) => (
        <Fragment key={`${rang}-${ligne}`}>
          {ligne === SAUT ? <i className="saut" /> : relier(SIGNES[style.separateur], visibles[position - 1]?.ligne)}
          {ligne !== SAUT && <Coordonnee ligne={ligne} rang={rang} nom={nom} />}
        </Fragment>
      ))}
    </address>
  );
}
