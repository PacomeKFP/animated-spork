import { RefreshCw } from "lucide-react";
import Dunes from "@/components/Dunes";
import { Button } from "@/components/ui/button";
import type { Profil } from "@/lib/donnees";
import { NIVEAUX } from "@/lib/filtres";
import { appeler, signaler } from "@/lib/session";
import type { Suivi } from "@/lib/suivi";
import { useTravail } from "@/lib/travaux";

const jour = (secondes: number) => new Date(secondes * 1000).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

function Actualiser({ derniere, occupe }: { derniere: number; occupe: boolean }) {
  const { occupe: envoi, message, lancer } = useTravail("recherche");
  const chercher = () =>
    lancer(async () => {
      await appeler("/api/moi/actualiser", "POST");
      await signaler();
      return "";
    });
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Button genre="doux" taille="moyen" disabled={occupe || envoi} onClick={chercher}>
        <RefreshCw className={occupe || envoi ? "animate-spin" : ""} /> {occupe ? "Recherche en cours" : "Nouvelles offres"}
      </Button>
      <p role="status" className="text-[0.8125rem] text-douce">
        {message || (occupe || !derniere ? "" : `Dernière : ${jour(derniere)}`)}
      </p>
    </div>
  );
}

export default function Accueil({ profil: { nom, quete, offres, derniere }, suivi, occupe }: { profil: Profil; suivi: Suivi; occupe: boolean }) {
  const chiffres = [
    [offres.filter(({ score }) => score >= NIVEAUX[0].minimum).length, "à viser"],
    [offres.filter(({ joursRestants }) => joursRestants >= 0 && joursRestants <= 7).length, "bientôt closes"],
    [Object.values(suivi).filter((statut) => statut === "postule").length, "postulées"],
  ];
  return (
    <section
      className="carte relative overflow-hidden bg-linear-to-br from-aube/70 via-papier to-lilas-pale px-5 pt-4 pb-10"
      style={{ "--tw-gradient-from": "var(--aube)" } as object}
    >
      <Dunes />
      <div className="relative">
        <h1 className="font-rond text-2xl leading-tight font-bold">Bonjour {nom.split(" ")[0]}</h1>
        <p className="text-sm text-douce text-pretty">{quete}</p>
        <dl className="mt-2.5 flex flex-wrap gap-x-5">
          {chiffres.map(([nombre, intitule]) => (
            <div key={intitule} className="flex items-baseline gap-1.5">
              <dd className="font-rond text-2xl font-bold tabular-nums">{nombre}</dd>
              <dt className="text-sm">{intitule}</dt>
            </div>
          ))}
        </dl>
        <Actualiser derniere={derniere} occupe={occupe} />
      </div>
    </section>
  );
}
