import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import Atelier from "@/components/editeur/Atelier";
import Bibliotheque from "@/components/moncv/Bibliotheque";
import { Button } from "@/components/ui/button";
import { lireCv, PRINCIPAL, useClasseur } from "@/lib/classeur";
import type { CvDocument } from "@/lib/cv";
import type { Profil } from "@/lib/donnees";
import { partager, useDocument } from "@/lib/edition";

type Props = { profil: Profil; principal: CvDocument };

/** Un CV de la bibliothèque ouvert dans l'éditeur. */
function Ouvert({ profil, principal, cle, fermer }: Props & { cle: string; fermer: () => void }) {
  const nom = useClasseur().find((dossier) => dossier.cle === cle)?.nom ?? "CV principal";
  const [propose] = useState(() => (cle === PRINCIPAL ? principal : (lireCv(cle) ?? principal)));
  const document = useDocument(cle, propose);
  const commun = cle === PRINCIPAL ? { partager: (morceau: Parameters<typeof partager>[1]) => partager(profil, morceau) } : {};
  return (
    <Atelier
      edition={{ ...document, ...commun, propose, contrat: "stage", themes: profil.themes }}
      titre={nom}
      fichier={nom}
      avant={
        <Button genre="nu" taille="moyen" onClick={fermer}>
          <ArrowLeft /> Mes CV
        </Button>
      }
    />
  );
}

export default function MesCv({ profil, ouvrirOffre }: { profil: Profil; ouvrirOffre: (id: string) => void }) {
  const [cle, ouvrir] = useState("");
  const { principal } = profil;
  if (!principal) return <p className="carte m-auto p-7 text-douce">Ton CV s'affichera ici dès qu'il sera prêt.</p>;
  if (cle) return <Ouvert key={cle} profil={profil} principal={principal} cle={cle} fermer={() => ouvrir("")} />;
  return <Bibliotheque profil={profil} principal={principal} ouvrir={ouvrir} ouvrirOffre={ouvrirOffre} />;
}
