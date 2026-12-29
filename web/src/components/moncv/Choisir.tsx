import { ChevronDown, Copy, FileText, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import Confirmation from "@/components/Confirmation";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import type { Classeur } from "@/lib/classeur";

const LIGNE = "flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-[0.9375rem] outline-none data-highlighted:bg-voile";

function Creer({ classeur, ouverte, fermer }: { classeur: Classeur; ouverte: boolean; fermer: () => void }) {
  const [nom, nommer] = useState("");
  const creer = () => {
    classeur.creer(nom.trim() || "Nouveau CV");
    nommer("");
  };
  return (
    <Confirmation
      titre="Nouveau CV"
      detail="Il part du CV affiché, tu peux ensuite tout changer sans toucher à l'original."
      action="Créer"
      confirmer={creer}
      ouverte={ouverte}
      changer={(ouvert: boolean) => !ouvert && fermer()}
      corps={<Champ nom="Nom du CV" invite="CV en anglais, CV conseil" valeur={nom} changer={nommer} />}
    />
  );
}

export default function Choisir({ classeur }: { classeur: Classeur }) {
  const { liste, actif, choisir, supprimer } = classeur;
  const [creation, demander] = useState(false);
  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button genre="nu" taille="moyen" className="max-w-full font-rond text-base font-bold text-encre">
            <span className="truncate">{actif.nom}</span> <ChevronDown />
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={8} className="bulle min-w-64 animate-in fade-in-0 zoom-in-96">
            {liste.map((cv) => (
              <DropdownMenu.Item key={cv.cle} className={LIGNE} onSelect={() => choisir(cv.cle)}>
                <FileText className="size-4 text-lilas-encre" /> {cv.nom}
              </DropdownMenu.Item>
            ))}
            <DropdownMenu.Separator className="my-1.5 h-px bg-trait" />
            <DropdownMenu.Item className={LIGNE} onSelect={() => demander(true)}>
              <Copy className="size-4" /> Nouveau CV à partir de celui-ci
            </DropdownMenu.Item>
            {actif !== liste[0] && (
              <DropdownMenu.Item className={`${LIGNE} text-argile-encre`} onSelect={() => supprimer(actif.cle)}>
                <Trash2 className="size-4" /> Supprimer « {actif.nom} »
              </DropdownMenu.Item>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <Creer classeur={classeur} ouverte={creation} fermer={() => demander(false)} />
    </>
  );
}
