import { PanelLeftClose, PanelLeftOpen, Redo2, RotateCcw, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import Telecharger from "@/components/editeur/Telecharger";
import { Button } from "@/components/ui/button";
import { Outil } from "@/components/ui/champs";
import type { Edition } from "@/lib/edition";
import { useSauvegarde } from "@/lib/memoire";

const ETATS = {
  attente: "Enregistrement",
  appareil: "Enregistré sur cet appareil",
  compte: "Enregistré en ligne",
  erreur: "Enregistrement impossible, télécharge le PDF",
};

export type PropsBandeau = { edition: Edition; titre: ReactNode; fichier: string; avant?: ReactNode };

export default function Bandeau({ edition, titre, fichier, avant, panneau, deplier }: PropsBandeau & { panneau: boolean; deplier: () => void }) {
  const etat = ETATS[useSauvegarde()];
  return (
    <header className="carte flex flex-none items-center gap-1 rounded-full px-2 py-1.5">
      {avant}
      <Button genre={panneau ? "pale" : "nu"} taille="moyen" aria-expanded={panneau} onClick={deplier}>
        {panneau ? <PanelLeftClose /> : <PanelLeftOpen />} <span className="max-sm:sr-only">Réglages</span>
      </Button>
      <div className="min-w-0 flex-1 px-2">
        <div className="truncate font-rond font-bold">{titre}</div>
      </div>
      <p role="status" className="px-2 text-[0.8125rem] whitespace-nowrap text-douce max-lg:hidden">
        {etat}
      </p>
      <Outil nom="Annuler" disabled={!edition.annuler} onClick={edition.annuler}>
        <Undo2 />
      </Outil>
      <Outil nom="Rétablir" disabled={!edition.refaire} onClick={edition.refaire}>
        <Redo2 />
      </Outil>
      <Outil nom="Revenir à la version proposée" disabled={!edition.reinitialiser} onClick={edition.reinitialiser} className="max-sm:hidden">
        <RotateCcw />
      </Outil>
      <Telecharger cv={edition.cv} fichier={fichier} className="ml-1 h-9" />
    </header>
  );
}
