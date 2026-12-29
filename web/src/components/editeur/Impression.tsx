import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Feuille from "@/components/cv/Feuille";
import type { CvDocument } from "@/lib/cv";
import { creerPdf } from "@/lib/pdf";

type Props = { cv: CvDocument; finir: (pdf: Blob | null) => void };

async function produire(feuille: HTMLElement, { nom, titre }: CvDocument["entete"]) {
  await document.fonts.ready;
  return creerPdf(feuille, { titre: `${titre}, ${nom}`, auteur: nom });
}

/** Feuille hors écran, montée le temps de produire le PDF. */
export default function Impression({ cv, finir }: Props) {
  const feuille = useRef<HTMLElement>(null);
  const lance = useRef(false);
  useEffect(() => {
    if (lance.current || !feuille.current) return;
    lance.current = true;
    produire(feuille.current, cv.entete).then(finir, () => finir(null));
  }, [cv, finir]);
  return createPortal(
    <div className="atelier" inert>
      <Feuille ref={feuille} cv={cv} />
    </div>,
    document.body,
  );
}
