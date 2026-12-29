import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Champ, Choix, Texte } from "@/components/ui/champs";
import { useAction } from "@/lib/admin";
import { enOptions } from "@/lib/options";
import { appeler } from "@/lib/session";

const VIERGE = { titre: "", entreprise: "", lieu: "", contrat: "Stage", url: "", description: "" };
const CONTRATS = enOptions({ Stage: "Stage", Alternance: "Alternance", CDI: "CDI", CDD: "CDD" });
type Props = { cle: string; recharger: () => Promise<void>; fermer: () => void };

export default function AjoutAnnonce({ cle, recharger, fermer }: Props) {
  const [annonce, setAnnonce] = useState(VIERGE);
  const { occupe, message, lancer } = useAction();
  const champ = (nom: keyof typeof VIERGE) => ({ valeur: annonce[nom], changer: (valeur: string) => setAnnonce({ ...annonce, [nom]: valeur }) });
  const ajouter = () =>
    lancer(async () => {
      await appeler(`/api/admin/personnes/${cle}/annonces`, "POST", annonce);
      await recharger();
      fermer();
      return "";
    });
  return (
    <div className="grid w-full gap-4 rounded-3xl bg-voile/60 p-5 sm:grid-cols-2">
      <Champ nom="Intitulé" {...champ("titre")} />
      <Champ nom="Entreprise" {...champ("entreprise")} />
      <Champ nom="Lieu" {...champ("lieu")} />
      <Choix nom="Contrat" options={CONTRATS} {...champ("contrat")} />
      <div className="space-y-4 sm:col-span-2">
        <Champ nom="Lien de l'annonce" {...champ("url")} />
        <Texte nom="Texte de l'annonce" {...champ("description")} aide="Au moins 200 caractères. Utile pour JobTeaser, dont les pages refusent les serveurs." />
        <Button disabled={occupe} onClick={ajouter}>
          Analyser cette annonce
        </Button>
        {message && <p className="text-sm text-argile-encre">{message}</p>}
      </div>
    </div>
  );
}
