import { cn } from "cn";
import { type RefObject, useRef } from "react";
import Feuille from "@/components/cv/Feuille";
import BarreTexte from "@/components/editeur/BarreTexte";
import Poignee from "@/components/editeur/Poignee";
import type { Edition } from "@/lib/edition";
import { Redaction } from "@/lib/redaction";
import { useGlissement, useHistorique, useReduction, useSurvol } from "@/lib/survol";
import { useDeplacement } from "@/lib/transport";

const REDUCTION_VISIBLE = 0.985;

function Avertir({ part, agrandir }: { part: number; agrandir: () => void }) {
  if (part > REDUCTION_VISIBLE) return null;
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-3 px-4 text-sm text-douce">
      Texte affiché à {Math.round(part * 100)} % de sa taille pour tenir sur une page.
      <button type="button" onClick={agrandir} className="font-medium text-lilas-encre underline-offset-4 hover:underline">
        Garder la taille exacte, quitte à passer sur deux pages
      </button>
    </p>
  );
}

type Props = { edition: Edition; suivre?: (rubrique: string) => void; className?: string };

function Plan({ edition, suivre, feuille }: Props & { feuille: RefObject<HTMLElement | null> }) {
  const cadre = useRef<HTMLDivElement>(null);
  const deplacer = useGlissement(edition, feuille);
  const { cible, outils, coin, viser, quitter } = useSurvol(edition, cadre);
  const { marque, etiquette, saisir, etirer, estLibre } = useDeplacement(edition.cv, deplacer, feuille);
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: suivi du survol pour placer les outils
    <div ref={cadre} className="relative" onMouseOver={viser} onMouseLeave={quitter} onFocus={viser}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: ouvre les réglages de la rubrique touchée */}
      <div onFocus={({ target }) => suivre?.(target.closest<HTMLElement>("[data-rubrique]")?.dataset.rubrique ?? "")}>
        <Redaction value={edition.modifier}>
          <Feuille ref={feuille} cv={edition.cv} />
        </Redaction>
      </div>
      {cible && (
        <div ref={outils} className="absolute top-0 left-0 z-20">
          <Poignee cible={cible} cv={edition.cv} modifier={deplacer} saisir={saisir(cible)} />
        </div>
      )}
      {cible && estLibre(cible) && (
        <button
          ref={coin}
          type="button"
          aria-label="Changer la largeur"
          onPointerDown={etirer(cible)}
          className="absolute top-0 left-0 z-20 h-8 w-2.5 cursor-ew-resize rounded-full bg-lilas shadow-douce"
        />
      )}
      <div ref={marque} hidden className="pointer-events-none fixed top-0 left-0 z-30 rounded-full bg-argile" />
      <div ref={etiquette} hidden className="bulle pointer-events-none fixed top-0 left-0 max-w-64 truncate rounded-full! px-4! py-2! text-sm font-medium" />
    </div>
  );
}

export default function Page({ edition, suivre, className }: Props) {
  const feuille = useRef<HTMLElement>(null);
  const part = useReduction(edition, feuille);
  useHistorique(edition);
  const agrandir = () =>
    edition.modifier(({ style }) => {
      style.unePage = false;
    });
  return (
    <div className={cn("mx-auto w-full space-y-3", className)}>
      <div className="sticky top-0 z-30">
        <BarreTexte page={feuille} edition={edition} />
      </div>
      <Avertir part={part} agrandir={agrandir} />
      <Plan edition={edition} suivre={suivre} feuille={feuille} />
    </div>
  );
}
