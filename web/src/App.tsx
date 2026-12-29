import { cn } from "cn";
import { useMemo, useState } from "react";
import Accueil from "@/components/offres/Accueil";
import Barre from "@/components/offres/Barre";
import Detail from "@/components/offres/Detail";
import Liste from "@/components/offres/Liste";
import Recherche from "@/components/offres/Recherche";
import Progression from "@/components/Progression";
import { type Etat, enCours } from "@/lib/admin";
import type { Profil } from "@/lib/donnees";
import { type Recherche as Criteres, chercher, RECHERCHE_VIDE } from "@/lib/filtres";
import { useSuivi } from "@/lib/suivi";

function useOffres(profil: Profil) {
  const [ouverte, ouvrir] = useState("");
  const [recherche, setRecherche] = useState(RECHERCHE_VIDE);
  const { suivi, noter } = useSuivi();
  const visibles = useMemo(() => chercher(profil.offres, recherche, suivi), [profil, recherche, suivi]);
  const modifier = (morceau: Partial<Criteres>) => setRecherche({ ...recherche, ...morceau });
  return { visibles, ouverte, recherche, suivi, ouvrir, noter, modifier };
}

export default function App({ profil, etat }: { profil: Profil; etat: Etat }) {
  const { visibles, ouverte, recherche, suivi, ouvrir, noter, modifier } = useOffres(profil);
  const offre = profil.offres.find(({ id }) => id === ouverte) ?? visibles[0];
  return (
    <div className="flex h-full flex-col gap-3 p-3 lg:grid lg:grid-cols-[14.5rem_minmax(22rem,1fr)_minmax(26rem,1.4fr)] lg:gap-4 lg:p-4">
      <Barre profil={profil} recherche={recherche} suivi={suivi} modifier={modifier} masquee={!!ouverte} />
      <main className={cn("-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 pb-4", ouverte && "max-lg:hidden")}>
        <Accueil profil={profil} suivi={suivi} />
        {enCours(etat) && <Progression etat={etat} />}
        <Recherche total={visibles.length} recherche={recherche} modifier={modifier} />
        <Liste offres={visibles} suivi={suivi} active={offre?.id} trieParScore={recherche.tri === "score"} ouvrir={ouvrir} />
      </main>
      <aside className={cn("min-h-0 flex-1", !ouverte && "max-lg:hidden")}>
        {offre && <Detail profil={profil} offre={offre} statut={suivi[offre.id]} noter={noter} fermer={() => ouvrir("")} />}
      </aside>
    </div>
  );
}
