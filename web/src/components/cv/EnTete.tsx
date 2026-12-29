import { memo, useContext } from "react";
import Texte from "@/components/cv/Texte";
import type { Entete } from "@/lib/cv";
import { Redaction, viser } from "@/lib/redaction";

function Coordonnees({ lignes }: { lignes: string[] }) {
  const suite = (rang: number) => ({
    couper:
      (avant: string, apres: string[]) =>
      ({ entete }: { entete: Entete }) => {
        entete.coordonnees.splice(rang, 1, avant, ...apres);
        viser({ bloc: "coordonnees", rang: rang + 1 });
      },
    fusionner: () => null,
  });
  return (
    <div className="coordonnees">
      {lignes.map((ligne, rang) => (
        <span key={`${rang}-${ligne}`}>
          <Texte
            valeur={ligne}
            invite="Coordonnée"
            repere={{ bloc: "coordonnees", rang }}
            suite={suite(rang)}
            ecrire={(texte) =>
              ({ entete }) =>
                entete.coordonnees.splice(rang, 1, ...(texte ? [texte] : []))
              }
          />
        </span>
      ))}
    </div>
  );
}

const INVITES = { titre: "Métier visé", nom: "Prénom et nom", disponibilite: "Disponibilité" };

function EnTete({ entete }: { entete: Entete }) {
  const redige = useContext(Redaction);
  const champ = (nom: keyof typeof INVITES) => (
    <Texte
      valeur={entete[nom]}
      invite={INVITES[nom]}
      ecrire={(texte) => (cv) => {
        cv.entete[nom] = texte;
      }}
    />
  );
  return (
    <header data-rubrique="entete">
      <div className="identite">
        <h1>{champ("titre")}</h1>
        <h2>
          <span>{champ("nom")}</span> {(redige || entete.disponibilite) && <span className="disponibilite">{champ("disponibilite")}</span>}
        </h2>
        <Coordonnees lignes={redige ? entete.coordonnees : entete.coordonnees.filter(Boolean)} />
      </div>
      {entete.photo && <img src={entete.photo} alt="" />}
    </header>
  );
}

export default memo(EnTete);
