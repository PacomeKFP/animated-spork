import { Redo2, RotateCcw, SlidersHorizontal, Undo2, X } from "lucide-react";
import { Dialog } from "radix-ui";
import Telecharger from "@/components/editeur/Telecharger";
import { Button } from "@/components/ui/button";
import { Outil } from "@/components/ui/champs";
import type { Edition } from "@/lib/edition";
import { useSauvegarde } from "@/lib/memoire";

const ETATS = { appareil: "Enregistré sur cet appareil", compte: "Enregistré en ligne", erreur: "Enregistrement impossible, télécharge le PDF" };
type Props = { edition: Edition; entreprise: string; panneau: boolean; deplier: () => void };

export default function Bandeau({ edition, entreprise, panneau, deplier }: Props) {
  const etat = ETATS[useSauvegarde()];
  return (
    <header className="carte flex flex-none items-center gap-1 rounded-full px-2 py-2">
      <Dialog.Close asChild>
        <Button genre="nu" taille="rond" aria-label="Fermer l'éditeur">
          <X />
        </Button>
      </Dialog.Close>
      <div className="min-w-0 flex-1 px-2">
        <Dialog.Title className="truncate font-rond font-bold">CV pour {entreprise}</Dialog.Title>
        <p className="truncate text-[0.8125rem] text-douce max-sm:hidden">{etat}</p>
      </div>
      <Outil nom="Annuler" disabled={!edition.annuler} onClick={edition.annuler}>
        <Undo2 />
      </Outil>
      <Outil nom="Rétablir" disabled={!edition.refaire} onClick={edition.refaire}>
        <Redo2 />
      </Outil>
      <Outil nom="Revenir à la version proposée" disabled={!edition.reinitialiser} onClick={edition.reinitialiser}>
        <RotateCcw />
      </Outil>
      <Button genre={panneau ? "plein" : "pale"} taille="rond" aria-label="Rubriques et thème" onClick={deplier} className="lg:hidden">
        <SlidersHorizontal />
      </Button>
      <Telecharger cv={edition.cv} entreprise={entreprise} className="ml-1.5 h-9" />
    </header>
  );
}
