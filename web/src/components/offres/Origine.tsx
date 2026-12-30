import { Check, ChevronDown, FileText, FolderPlus, RotateCcw, Star } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { type Dossier, garder, PRINCIPAL, promouvoir, useClasseur } from "@/lib/classeur";
import type { CvDocument } from "@/lib/cv";
import type { Offre } from "@/lib/donnees";
import type { useCv } from "@/lib/edition";

type Props = { edition: ReturnType<typeof useCv>; principal: CvDocument; offre: Offre };

const TOUJOURS: Dossier = { cle: PRINCIPAL, nom: "CV principal" };
const LIGNE = "flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-[0.9375rem] outline-none data-highlighted:bg-voile";

function Bases({ edition: { base, changerBase }, actuelle, children }: { edition: Props["edition"]; actuelle: Dossier; children: ReactNode }) {
  const dossiers = [TOUJOURS, ...useClasseur()];
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button genre="doux" taille="moyen" className="max-w-full min-w-0">
          <FileText /> <span className="truncate">{actuelle.nom}</span> <ChevronDown />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="start" sideOffset={8} className="bulle z-30 max-w-96 min-w-72 animate-in fade-in-0 zoom-in-96">
          <DropdownMenu.Label className="px-3 py-1.5 text-[0.8125rem] text-douce">Partir d'un autre CV</DropdownMenu.Label>
          {dossiers.map((dossier) => (
            <DropdownMenu.Item key={dossier.cle} className={LIGNE} onSelect={() => changerBase(dossier.cle)}>
              <span className="min-w-0 flex-1 truncate">{dossier.nom}</span> {dossier.cle === base && <Check className="size-4 text-mousse-encre" />}
            </DropdownMenu.Item>
          ))}
          <DropdownMenu.Separator className="my-1.5 h-px bg-trait" />
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** D'où vient le CV affiché, et où le ranger pour s'en resservir. */
export default function Origine({ edition, principal, offre }: Props) {
  const [range, dire] = useState("");
  const actuelle = [TOUJOURS, ...useClasseur()].find(({ cle }) => cle === edition.base) ?? TOUJOURS;
  const enregistrer = () => {
    garder(edition.cv, `${offre.entreprise}, ${offre.titre}`.slice(0, 60));
    dire("Rangé dans Mes CV");
  };
  const hisser = () => {
    promouvoir(edition.cv, principal);
    dire("C'est ton nouveau CV principal");
  };
  return (
    <div className="flex min-w-0 flex-1 basis-64 flex-wrap items-center gap-x-2 gap-y-1">
      <Bases edition={edition} actuelle={actuelle}>
        <DropdownMenu.Item className={LIGNE} onSelect={hisser}>
          <Star className="size-4" /> En faire mon CV principal
        </DropdownMenu.Item>
        <DropdownMenu.Item className={LIGNE} disabled={!edition.reinitialiser} onSelect={() => edition.reinitialiser?.()}>
          <RotateCcw className="size-4" /> Effacer mes retouches
        </DropdownMenu.Item>
      </Bases>
      <Button genre="doux" taille="moyen" onClick={enregistrer}>
        <FolderPlus /> Garder dans Mes CV
      </Button>
      <p role="status" className="text-[0.8125rem] text-douce">
        {range || (edition.reinitialiser ? "Retouché pour cette offre" : "Suit les changements de ce CV")}
      </p>
    </div>
  );
}
