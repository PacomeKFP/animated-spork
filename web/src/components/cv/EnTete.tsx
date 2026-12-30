import { type CSSProperties, memo, useContext } from "react";
import Coordonnees from "@/components/cv/Coordonnees";
import Dessins from "@/components/cv/Dessins";
import Texte from "@/components/cv/Texte";
import { type ChampEntete, type Entete, RANGS } from "@/lib/cv";
import { enCss, points } from "@/lib/lettre";
import { useMise } from "@/lib/mise";
import { Redaction } from "@/lib/redaction";

type Ecrit = Exclude<ChampEntete, "coordonnees">;
const INVITES: Record<Ecrit, string> = { titre: "Métier visé", nom: "Prénom et nom", disponibilite: "Disponibilité" };

function Champ({ entete, nom }: { entete: Entete; nom: Ecrit }) {
  const ecrire =
    (texte: string) =>
    (cv: { entete: Entete }): void => {
      cv.entete[nom] = texte;
    };
  return <Texte champ={`entete.${nom}`} sorte={nom} valeur={entete[nom]} invite={INVITES[nom]} ecrire={ecrire} />;
}

function Rang({ entete, champs, premier }: { entete: Entete; champs: ChampEntete[]; premier: boolean }) {
  const redige = useContext(Redaction);
  const { lettre } = useMise();
  const [tete, ...suite] = champs.filter((champ): champ is Ecrit => champ !== "coordonnees" && (!!redige || !!entete[champ]));
  if (!tete) return null;
  const Balise = tete === "disponibilite" ? "p" : premier ? "h1" : "h2";
  const style = (champ: Ecrit) => enCss(lettre(champ, entete.reglages?.[champ]));
  return (
    <Balise className={`rang ${tete}`} style={style(tete)}>
      <span>
        <Champ entete={entete} nom={tete} />
      </span>
      {suite.map((champ) => (
        <span key={champ} className={champ} style={style(champ)}>
          <Champ entete={entete} nom={champ} />
        </span>
      ))}
    </Balise>
  );
}

const encadrer = ({ x, y, l, h, rond }: NonNullable<Entete["cadre"]>): CSSProperties => ({
  position: "absolute",
  ...{ left: points(x), top: points(y), width: points(l), height: points(h) },
  borderRadius: rond ? "50%" : 0,
});

function EnTete({ entete }: { entete: Entete }) {
  const { style, lettre } = useMise();
  const { rangs = RANGS, photo, photoGauche, cadre, reglages } = entete;
  const premier = rangs.findIndex((rang) => rang.some((champ) => champ === "titre" || champ === "nom"));
  const portrait = photo && <img src={photo} alt="" style={style.gabarit && cadre ? encadrer(cadre) : enCss(reglages?.photo)} />;
  const aDroite = style.contact === "droite" && <Coordonnees entete={entete} />;
  return (
    <header data-rubrique="entete" style={enCss(lettre("entete" as never, reglages?.entete))}>
      <Dessins traces={reglages?.entete?.traces} />
      {photoGauche && portrait}
      <div className="identite">
        {rangs.map((rang, position) =>
          rang.includes("coordonnees") ? (
            !aDroite && <Coordonnees key="coordonnees" entete={entete} />
          ) : (
            <Rang key={rang.join()} entete={entete} champs={rang} premier={position === premier} />
          ),
        )}
      </div>
      {aDroite}
      {!photoGauche && portrait}
    </header>
  );
}

export default memo(EnTete);
