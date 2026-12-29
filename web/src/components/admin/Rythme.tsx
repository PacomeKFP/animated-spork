import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Choix } from "@/components/ui/champs";
import { useAction } from "@/lib/admin";
import { enOptions } from "@/lib/options";
import { appeler } from "@/lib/session";

const RYTHMES = enOptions({ jamais: "À la demande seulement", quotidien: "Chaque nuit", triple: "Tous les trois jours", hebdomadaire: "Chaque semaine" });

export default function Rythme({ rythme, recharger }: { rythme: string; recharger: () => Promise<void> }) {
  const { occupe, message, lancer } = useAction();
  const regler = (choix: string) =>
    lancer(async () => {
      await appeler("/api/admin/rythme", "PUT", { rythme: choix });
      await recharger();
      return "Rythme enregistré.";
    });
  const actualiser = () =>
    lancer(async () => {
      const lancees = await appeler<number>("/api/admin/actualiser", "POST");
      await recharger();
      return `Recherche lancée pour ${lancees} espace${lancees > 1 ? "s" : ""}.`;
    });
  return (
    <section className="carte flex flex-wrap items-end gap-4 p-5">
      <div className="min-w-0 flex-1 basis-64">
        <h2 className="font-rond text-xl font-bold">Nouvelles offres</h2>
        <p className="text-sm text-douce">{message || "Après le relevé de 5 h, la recherche se relance pour chaque personne selon ce rythme."}</p>
      </div>
      <div className="w-60">
        <Choix nom="Recherche automatique" options={RYTHMES} valeur={rythme} changer={regler} />
      </div>
      <Button genre="doux" disabled={occupe} onClick={actualiser}>
        <RefreshCw /> Tout actualiser
      </Button>
    </section>
  );
}
