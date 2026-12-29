import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import { memo } from "react";
import { Anneau, Monogramme, Puce } from "@/components/ui/reperes";
import { cloture, enRedaction, estStage, type Offre, situer } from "@/lib/donnees";
import { NIVEAUX, niveau } from "@/lib/filtres";
import { STATUTS, type Statut, type Suivi } from "@/lib/suivi";

function Reperes({ offre, statut }: { offre: Offre; statut?: Statut }) {
  const echeance = cloture(offre);
  return (
    <span className="mt-2 flex flex-wrap gap-1.5">
      {echeance && <Puce genre={offre.joursRestants <= 3 ? "argile" : "voile"}>{echeance}</Puce>}
      {!estStage(offre) && <Puce>{offre.contrat}</Puce>}
      {offre.simplifiee && <Puce>Candidature simplifiée</Puce>}
      {enRedaction(offre) && (
        <Puce genre="lilas">
          <LoaderCircle className="animate-spin" /> Adaptation en cours
        </Puce>
      )}
      {statut && statut !== "etudier" && <Puce genre="lilas">{STATUTS[statut]}</Puce>}
    </span>
  );
}

type PropsLigne = { offre: Offre; statut?: Statut; active: boolean; ouvrir: (id: string) => void };

const Ligne = memo(({ offre, statut, active, ouvrir }: PropsLigne) => {
  return (
    <button
      type="button"
      aria-current={active}
      onClick={() => ouvrir(offre.id)}
      className={cn(
        "flex w-full gap-3 rounded-3xl p-3.5 text-left transition duration-200 [content-visibility:auto] [contain-intrinsic-size:auto_7rem]",
        active ? "bg-papier shadow-haute ring-2 ring-argile/45" : "bg-papier/75 ring-1 ring-trait/70 hover:bg-papier hover:shadow-douce",
      )}
    >
      <Monogramme nom={offre.entreprise} />
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 leading-snug font-medium">{offre.titre}</span>
        <span className="mt-0.5 block truncate text-sm text-douce">{[offre.entreprise, situer(offre)].filter(Boolean).join(", ")}</span>
        <Reperes offre={offre} statut={statut} />
      </span>
      <Anneau score={offre.score} rang={niveau(offre)} />
    </button>
  );
});

function regrouper(offres: Offre[], trieParScore: boolean) {
  if (!trieParScore) return [{ nom: "", offres }];
  return NIVEAUX.map(({ nom }, rang) => ({ nom, offres: offres.filter((offre) => niveau(offre) === rang) })).filter((groupe) => groupe.offres.length);
}

type Props = { offres: Offre[]; suivi: Suivi; active?: string; trieParScore: boolean; ouvrir: (id: string) => void };

export default function Liste({ offres, suivi, active, trieParScore, ouvrir }: Props) {
  if (!offres.length) return <p className="py-16 text-center text-douce">Aucune offre ne correspond. Retire un filtre pour en retrouver.</p>;
  return regrouper(offres, trieParScore).map((groupe) => (
    <section key={groupe.nom}>
      {groupe.nom && (
        <h2 className="flex items-baseline gap-2 px-2 pt-2 pb-2.5 font-rond font-bold">
          {groupe.nom} <span className="font-sans text-sm font-normal text-douce tabular-nums">{groupe.offres.length}</span>
        </h2>
      )}
      <ul className="grid grid-cols-1 gap-2 md:max-xl:grid-cols-2">
        {groupe.offres.map((offre) => (
          <li key={offre.id}>
            <Ligne offre={offre} statut={suivi[offre.id]} active={offre.id === active} ouvrir={ouvrir} />
          </li>
        ))}
      </ul>
    </section>
  ));
}
