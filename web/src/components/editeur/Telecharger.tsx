import { Download, LoaderCircle } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import Feuille from "@/components/cv/Feuille";
import { Button } from "@/components/ui/button";
import { type CvDocument, nommerFichier } from "@/lib/cv";
import { creerPdf } from "@/lib/pdf";
import { telecharger } from "@/lib/telecharger";

type Props = { cv: CvDocument; entreprise: string; className?: string };

function useExport({ cv, entreprise }: Props) {
  const feuille = useRef<HTMLElement>(null);
  const [etat, setEtat] = useState<"pret" | "encours" | "echec">("pret");
  const exporter = async () => {
    if (!feuille.current) return;
    setEtat("encours");
    try {
      const { nom, titre } = cv.entete;
      telecharger(await creerPdf(feuille.current, { titre: `${titre}, ${nom}`, auteur: nom }), `${nommerFichier(nom, entreprise)}.pdf`);
      setEtat("pret");
    } catch {
      setEtat("echec");
    }
  };
  return { feuille, etat, exporter };
}

export default function Telecharger(props: Props) {
  const { feuille, etat, exporter } = useExport(props);
  return (
    <>
      <Button onClick={exporter} disabled={etat === "encours"} className={props.className}>
        {etat === "encours" ? <LoaderCircle className="animate-spin" /> : <Download />}
        {etat === "echec" ? "Échec, réessayer" : "PDF"}
      </Button>
      {createPortal(
        <div className="atelier" inert>
          <Feuille ref={feuille} cv={props.cv} />
        </div>,
        document.body,
      )}
    </>
  );
}
