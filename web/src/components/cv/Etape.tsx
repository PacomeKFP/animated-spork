import type { ReactNode } from "react";
import Dessins from "@/components/cv/Dessins";
import Lignes from "@/components/cv/Lignes";
import Texte from "@/components/cv/Texte";
import { type Element, FORMES, type Section } from "@/lib/cv";
import { dansElement } from "@/lib/edition";
import { enCss, type Lettre, type Role } from "@/lib/lettre";
import { useMise } from "@/lib/mise";
import { useRedige } from "@/lib/redaction";

type Props = { section: Section; element: Element };
type Nom = "titre" | "dates" | "lieu" | "droite";
const CHAMPS: Record<Nom, { sorte: Role; invite: string }> = {
  titre: { sorte: "intitule", invite: "Intitulé" },
  dates: { sorte: "dates", invite: "Dates" },
  lieu: { sorte: "lieu", invite: "Entreprise ou école, ville" },
  droite: { sorte: "dates", invite: "Complément" },
};

function Champ({ section, element, nom }: Props & { nom: Nom }) {
  const ecrire = (texte: string) =>
    dansElement(section.id, element.id, (cible) => {
      cible[nom] = texte;
    });
  return <Texte champ={`${section.id}.${element.id}.${nom}`} valeur={element[nom] ?? ""} ecrire={ecrire} {...CHAMPS[nom]} />;
}

type Tete = Props & { lettre: (nom: Nom) => Lettre; bout: ReactNode };

function Intitule({ lettre, bout, ...props }: Tete) {
  const { puce } = lettre("titre");
  return (
    <h4 style={enCss(lettre("titre"))} data-puce={puce?.signe}>
      <span>
        <Champ {...props} nom="titre" />
      </span>
      {bout}
    </h4>
  );
}

function Lieu({ lettre, bout, ...props }: Tete) {
  return (
    <p className="lieu" style={enCss(lettre("lieu"))}>
      <span>
        <Champ {...props} nom="lieu" />
      </span>
      {bout}
    </p>
  );
}

function Ecrits({ section, element }: Props) {
  const { style, lettre } = useMise(section.place === "cote");
  const { puces } = FORMES[section.forme];
  const reglee = lettre(puces ? "puces" : "texte", element.reglages?.lignes);
  const ecrire = (lignes: string[]) =>
    dansElement(section.id, element.id, (cible) => {
      cible.lignes = lignes;
    });
  return (
    <Lignes
      champ={`${section.id}.${element.id}.lignes`}
      lignes={element.lignes}
      signe={puces ? (reglee.puce?.signe ?? style.puces) : undefined}
      colonnes={section.elements.length > 1 ? undefined : section.colonnes}
      lettre={reglee}
      nue={lettre("texte", element.reglages?.nues)}
      ecrire={ecrire}
    />
  );
}

const ecarts = ({ reglages }: Element) => ({ style: enCss(reglages?.bloc), traces: reglages?.bloc?.traces });

export default function Etape(props: Props) {
  const { section, element } = props;
  const redige = useRedige();
  const mise = useMise(section.place === "cote");
  const forme = FORMES[section.forme];
  const lettre = (nom: Nom) => mise.lettre(CHAMPS[nom].sorte, element.reglages?.[nom]);
  const present = (nom: Nom) => (nom === "droite" ? element.droite !== undefined : redige || !!element[nom]);
  const auBout = (nom: Nom) =>
    forme.dates && present(nom) ? (
      <time style={enCss(lettre(nom))}>
        <Champ {...props} nom={nom} />
      </time>
    ) : null;
  const [boutTitre, boutLieu] = (mise.style.dates === "lieu" ? (["droite", "dates"] as const) : (["dates", "droite"] as const)).map(auBout);
  const { style, traces } = ecarts(element);
  return (
    <div className="etape" data-bloc={element.id} style={style}>
      <Dessins traces={traces} />
      {forme.titre && (present("titre") || boutTitre) && <Intitule {...props} lettre={lettre} bout={boutTitre} />}
      {forme.dates && (present("lieu") || boutLieu) && <Lieu {...props} lettre={lettre} bout={boutLieu} />}
      <Ecrits {...props} />
    </div>
  );
}
