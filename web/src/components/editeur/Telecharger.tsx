import { Download, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Feuille from "@/components/cv/Feuille";
import { Button } from "@/components/ui/button";
import { type CvDocument, nommerFichier } from "@/lib/cv";
import { creerPdf } from "@/lib/pdf";
import { telecharger } from "@/lib/telecharger";

type Props = { cv: CvDocument; fichier: string; className?: string };

async function produire(feuille: HTMLElement, { nom, titre }: CvDocument["entete"], fichier: string) {
  await document.fonts.ready;
  telecharger(await creerPdf(feuille, { titre: `${titre}, ${nom}`, auteur: nom }), `${nommerFichier(nom, fichier)}.pdf`);
}

function Impression({ cv, fichier, finir }: Props & { finir: (reussi: boolean) => void }) {
  const feuille = useRef<HTMLElement>(null);
  const lance = useRef(false);
  useEffect(() => {
    if (lance.current || !feuille.current) return;
    lance.current = true;
    produire(feuille.current, cv.entete, fichier).then(
      () => finir(true),
      () => finir(false),
    );
  }, [cv, fichier, finir]);
  return createPortal(
    <div className="atelier" inert>
      <Feuille ref={feuille} cv={cv} />
    </div>,
    document.body,
  );
}

export default function Telecharger(props: Props) {
  const [etat, setEtat] = useState<"pret" | "encours" | "echec">("pret");
  const occupe = etat === "encours";
  return (
    <>
      <Button onClick={() => setEtat("encours")} disabled={occupe} className={props.className}>
        {occupe ? <LoaderCircle className="animate-spin" /> : <Download />}
        {etat === "echec" ? "Échec, réessayer" : "PDF"}
      </Button>
      {occupe && <Impression {...props} finir={(reussi) => setEtat(reussi ? "pret" : "echec")} />}
    </>
  );
}
