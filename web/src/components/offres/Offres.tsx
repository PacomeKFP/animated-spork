import { cn } from "cn";
import { useMemo } from "react";
import Accueil from "@/components/offres/Accueil";
import Detail from "@/components/offres/Detail";
import Liste from "@/components/offres/Liste";
import Recherche from "@/components/offres/Recherche";
import Progression from "@/components/Progression";
import { type Etat, enCours } from "@/lib/admin";
import type { Profil } from "@/lib/donnees";
import { type Recherche as Criteres, chercher } from "@/lib/filtres";
import { usePreference } from "@/lib/preference";
import type { Statut, Suivi } from "@/lib/suivi";

type Props = {
  profil: Profil;
  etat: Etat;
  suivi: Suivi;
  noter: (id: string, statut: Statut) => void;
  recherche: Criteres;
  modifier: (morceau: Partial<Criteres>) => void;
  ouverte: string;
  ouvrir: (id: string) => void;
  vue: string;
  montrer: (vue: string) => void;
};

function useChoix({ profil, recherche, suivi, ouverte, ouvrir }: Props) {
  const visibles = useMemo(() => chercher(profil.offres, recherche, suivi), [profil, recherche, suivi]);
  const offre = profil.offres.find(({ id }) => id === ouverte) ?? visibles[0];
  const rang = visibles.findIndex(({ id }) => id === offre?.id);
  const voisine = (pas: number) => (visibles[rang + pas] ? () => ouvrir(visibles[rang + pas].id) : undefined);
  return { visibles, offre, precedente: voisine(-1), suivante: voisine(1) };
}

function Colonne({ profil, etat, suivi, recherche, modifier, ouvrir, choix: { visibles, offre } }: Props & { choix: ReturnType<typeof useChoix> }) {
  return (
    <>
      <Accueil profil={profil} suivi={suivi} occupe={enCours(etat)} />
      {enCours(etat) && <Progression etat={etat} />}
      <Recherche metiers={profil.metiers} total={visibles.length} recherche={recherche} modifier={modifier} />
      <Liste offres={visibles} suivi={suivi} active={offre?.id} trieParScore={recherche.tri === "score"} ouvrir={ouvrir} />
    </>
  );
}

const LISTE = "-mx-1 min-h-0 min-w-0 flex-1 space-y-3 overflow-y-auto px-1 pb-4 xl:max-w-100 xl:flex-none xl:basis-1/3 2xl:max-w-112";

export default function Offres(props: Props) {
  const { profil, suivi, noter, ouverte, ouvrir, vue, montrer: choisir } = props;
  const [liste, montrer] = usePreference("liste", true);
  const choix = useChoix(props);
  const { offre, precedente, suivante } = choix;
  const trajet = { liste, montrer, precedente, suivante, fermer: () => ouvrir("") };
  return (
    <>
      <main className={cn(LISTE, ouverte && "max-xl:hidden", !liste && "xl:hidden")}>
        <Colonne {...props} choix={choix} />
      </main>
      <aside className={cn("min-h-0 min-w-0 flex-1", !ouverte && "max-xl:hidden")}>
        {offre && <Detail profil={profil} vue={vue} choisir={choisir} offre={offre} statut={suivi[offre.id]} noter={noter} {...trajet} />}
      </aside>
    </>
  );
}
