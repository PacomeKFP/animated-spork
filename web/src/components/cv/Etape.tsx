import type { ReactNode } from "react";
import Lignes from "@/components/cv/Lignes";
import Texte from "@/components/cv/Texte";
import { type Element, FORMES, type Section } from "@/lib/cv";
import { dansElement } from "@/lib/edition";
import { enCss, type Lettre, type Role } from "@/lib/lettre";
import { useMise } from "@/lib/mise";
import { useRedige } from "@/lib/redaction";

type Props = { section: Section; element: Element };
type Nom = "titre" | "dates" | "lieu";
const CHAMPS: Record<Nom, { sorte: Role; invite: string }> = {
  titre: { sorte: "intitule", invite: "Intitulé" },
  dates: { sorte: "dates", invite: "Dates" },
  lieu: { sorte: "lieu", invite: "Entreprise ou école, ville" },
};

function Champ({ section, element, nom }: Props & { nom: Nom }) {
  const ecrire = (texte: string) =>
    dansElement(section.id, element.id, (cible) => {
      cible[nom] = texte;
    });
  return <Texte champ={`${section.id}.${element.id}.${nom}`} valeur={element[nom]} ecrire={ecrire} {...CHAMPS[nom]} />;
}

type Tete = Props & { lettre: (nom: Nom) => Lettre; date: ReactNode; surLieu: boolean };

function Intitule({ lettre, date, surLieu, ...props }: Tete) {
  const { puce } = lettre("titre");
  return (
    <h4 style={enCss(lettre("titre"))} data-puce={puce?.signe}>
      <span>
        <Champ {...props} nom="titre" />
      </span>
      {!surLieu && date}
    </h4>
  );
}

function Lieu({ lettre, date, surLieu, ...props }: Tete) {
  return (
    <p className="lieu" style={enCss(lettre("lieu"))}>
      <span>
        <Champ {...props} nom="lieu" />
      </span>
      {surLieu && date}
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
      ecrire={ecrire}
    />
  );
}

export default function Etape(props: Props) {
  const { section, element } = props;
  const redige = useRedige();
  const mise = useMise(section.place === "cote");
  const forme = FORMES[section.forme];
  const lettre = (nom: Nom) => mise.lettre(CHAMPS[nom].sorte, element.reglages?.[nom]);
  const surLieu = mise.style.dates === "lieu";
  const present = (...noms: Nom[]) => redige || noms.some((nom) => element[nom]);
  const date = forme.dates && present("dates") && (
    <time style={enCss(lettre("dates"))}>
      <Champ {...props} nom="dates" />
    </time>
  );
  const tete = { ...props, lettre, date, surLieu };
  return (
    <div className="etape" data-bloc={element.id} style={enCss(element.reglages?.bloc)}>
      {forme.titre && present("titre", ...(surLieu ? [] : (["dates"] as const))) && <Intitule {...tete} />}
      {forme.dates && present("lieu", ...(surLieu ? (["dates"] as const) : [])) && <Lieu {...tete} />}
      <Ecrits {...props} />
    </div>
  );
}
