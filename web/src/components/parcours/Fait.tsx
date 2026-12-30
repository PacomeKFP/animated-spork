import { PenLine, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Champ, Outil, Texte } from "@/components/ui/champs";
import { useAction } from "@/lib/admin";
import type { Fait, Recit } from "@/lib/donnees";
import { ORIGINES } from "@/lib/parcours";

type Props = { fait: Fait; origine: Recit["origine"]; changer: (fait: Fait | null) => Promise<void> };

function Corriger({ fait, changer, fermer }: Omit<Props, "origine"> & { fermer: () => void }) {
  const [brouillon, noter] = useState(fait);
  const { occupe, message, lancer } = useAction();
  const enregistrer = () =>
    lancer(async () => {
      await changer(brouillon);
      fermer();
      return "";
    });
  return (
    <li className="space-y-3 rounded-2xl bg-voile p-3">
      <Champ nom="Sujet" valeur={brouillon.nom} changer={(nom) => noter({ ...brouillon, nom })} />
      <Texte nom="Information" valeur={brouillon.valeur} changer={(valeur) => noter({ ...brouillon, valeur })} />
      <div className="flex items-center gap-2">
        <Button taille="moyen" disabled={occupe || !brouillon.nom || !brouillon.valeur} onClick={enregistrer}>
          Enregistrer
        </Button>
        <Button genre="nu" taille="moyen" onClick={fermer}>
          Annuler
        </Button>
        <p className="text-sm text-argile-encre">{message}</p>
      </div>
    </li>
  );
}

export function FaitLu({ fait, origine, changer }: Props) {
  const [ouvert, ouvrir] = useState(false);
  if (ouvert) return <Corriger fait={fait} changer={changer} fermer={() => ouvrir(false)} />;
  return (
    <li className="group flex items-start gap-2 rounded-2xl px-2 py-1.5 transition hover:bg-voile">
      <p className="min-w-0 flex-1 text-[0.9375rem]">
        <span className="text-douce">{fait.nom} : </span>
        {fait.valeur}
        {origine === "agent" && <span className="ml-2 rounded-full bg-lilas-pale px-2 py-0.5 text-xs text-lilas-encre">{ORIGINES.agent}</span>}
      </p>
      <span className="flex flex-none opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100">
        <Outil nom="Corriger" onClick={() => ouvrir(true)}>
          <PenLine />
        </Outil>
        <Outil nom="Effacer" onClick={() => changer(null)}>
          <Trash2 />
        </Outil>
      </span>
    </li>
  );
}
