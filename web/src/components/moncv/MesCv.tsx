import { useMemo } from "react";
import Atelier from "@/components/editeur/Atelier";
import Partage from "@/components/editeur/Partage";
import APropos from "@/components/moncv/APropos";
import Choisir from "@/components/moncv/Choisir";
import { useClasseur } from "@/lib/classeur";
import { type Cv, composerPrincipal } from "@/lib/cv";
import type { Profil } from "@/lib/donnees";
import { type Edition, partager, useDocument } from "@/lib/edition";

function Diffuser({ edition: { cv, propose, partager: diffuser } }: { edition: Edition }) {
  const modifiees = cv.sections.filter((section) => !propose.sections.includes(section) && section.id !== "profil");
  const { nom, coordonnees, photo } = cv.entete;
  return (
    <Partage
      nom="Reprendre dans les CV des offres"
      precision={`En-tête, thème et rubriques modifiées ici (${modifiees.map(({ titre }) => titre).join(", ") || "aucune"}) remplaceront ceux des CV de toutes les offres. Le métier visé et le profil restent propres à chaque offre.`}
      partager={() => diffuser?.({ entete: { nom, coordonnees, photo }, sections: modifiees, style: cv.style })}
    />
  );
}

function Classeur({ profil, source }: { profil: Profil; source: Cv }) {
  const propose = useMemo(() => composerPrincipal(source), [source]);
  const classeur = useClasseur(propose);
  const { cle, nom } = classeur.actif;
  const document = useDocument(cle, propose);
  const edition: Edition = { ...document, propose, contrat: "stage", themes: profil.themes, partager: (morceau) => partager(profil, morceau) };
  const contenu = (
    <div className="space-y-5">
      <APropos cv={edition.cv} />
      <Diffuser edition={edition} />
    </div>
  );
  return <Atelier key={cle} edition={edition} titre={<Choisir classeur={classeur} />} fichier={nom} extra={{ nom: "Moi", contenu }} depart="extra" />;
}

export default function MesCv({ profil }: { profil: Profil }) {
  if (profil.cv) return <Classeur profil={profil} source={profil.cv} />;
  return <p className="carte m-auto p-7 text-douce">Ton CV est en cours de mise en forme. Il s'affichera ici dans un instant.</p>;
}
