import { Check, Save } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import { useAction } from "@/lib/admin";
import { type Collection, MES_THEMES } from "@/lib/collection";
import type { Style } from "@/lib/styles";

type Props = { style: Style; poser: (style: Style) => void; collection: Collection };

export default function Enregistrer({ style, poser, collection: { themes, garder, intitule } }: Props) {
  const [nom, nommer] = useState("");
  const { message, lancer } = useAction();
  const actuel = themes.find(({ cle, genre }) => cle === style.modele && genre === MES_THEMES);
  const enregistrer = (cle: string, titre: string) =>
    lancer(async () => {
      const theme = { cle, nom: titre, genre: MES_THEMES, style: { ...style, modele: cle } };
      garder(theme);
      poser(theme.style);
      nommer("");
      return `« ${titre} » est dans ta galerie.`;
    });
  return (
    <section className="space-y-2.5 rounded-3xl bg-lilas-pale/60 p-3.5">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Champ nom={intitule} invite="Nom du thème" valeur={nom} changer={nommer} />
        </div>
        <Button taille="moyen" className="mb-1" disabled={!nom.trim()} onClick={() => enregistrer(`perso-${crypto.randomUUID().slice(0, 8)}`, nom.trim())}>
          <Save /> Garder
        </Button>
      </div>
      {actuel && (
        <Button genre="doux" taille="moyen" onClick={() => enregistrer(actuel.cle, actuel.nom)}>
          <Check /> <span className="max-w-52 truncate">Mettre à jour « {actuel.nom} »</span>
        </Button>
      )}
      {message && (
        <p role="status" className="px-1 text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
