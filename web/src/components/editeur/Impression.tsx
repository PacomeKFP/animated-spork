import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Feuille from "@/components/cv/Feuille";
import type { CvDocument } from "@/lib/cv";
import { creerPdf } from "@/lib/pdf";
import { brut } from "@/lib/riche";

export type Format = "pdf" | "word";
type Props = { cv: CvDocument; format: Format; finir: (fichier: Blob | null) => void };

async function produire(feuille: HTMLElement, cv: CvDocument, format: Format) {
  await document.fonts.ready;
  const [nom, titre] = [cv.entete.nom, cv.entete.titre].map(brut);
  if (format === "pdf") return creerPdf(feuille, { titre: [titre, nom].filter(Boolean).join(", "), auteur: nom });
  const { creerWord } = await import("@/lib/word");
  return creerWord(cv, Number(feuille.style.getPropertyValue("--taille")) || 1);
}

/** Feuille hors écran, montée le temps de produire le fichier. */
export default function Impression({ cv, format, finir }: Props) {
  const feuille = useRef<HTMLElement>(null);
  const lance = useRef(false);
  useEffect(() => {
    if (lance.current || !feuille.current) return;
    lance.current = true;
    produire(feuille.current, cv, format).then(finir, () => finir(null));
  }, [cv, format, finir]);
  return createPortal(
    <div className="atelier" inert>
      <Feuille ref={feuille} cv={cv} />
    </div>,
    document.body,
  );
}
