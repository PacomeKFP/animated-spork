import { useState } from "react";
import MonAgent from "@/components/agent/MonAgent";
import MesCv from "@/components/moncv/MesCv";
import Barre, { type Page } from "@/components/offres/Barre";
import Offres from "@/components/offres/Offres";
import MonParcours from "@/components/parcours/MonParcours";
import type { Etat } from "@/lib/admin";
import type { Profil } from "@/lib/donnees";
import { RECHERCHE_VIDE, type Recherche } from "@/lib/filtres";
import { usePreference } from "@/lib/preference";
import { useSuivi } from "@/lib/suivi";

export default function App({ profil, etat }: { profil: Profil; etat: Etat }) {
  const [page, aller] = useState<Page>("offres");
  const [recherche, setRecherche] = useState(RECHERCHE_VIDE);
  const [ouverte, ouvrir] = useState("");
  const [vue, montrer] = usePreference("vue-offre", "affinite");
  const { suivi, noter } = useSuivi();
  const modifier = (morceau: Partial<Recherche>) => setRecherche({ ...recherche, ...morceau });
  const filtrer = (morceau: Partial<Recherche>) => {
    modifier(morceau);
    aller("offres");
  };
  const ouvrirOffre = (id: string) => {
    ouvrir(id);
    montrer("cv");
    aller("offres");
  };
  const choix = { recherche, modifier, ouverte, ouvrir, vue, montrer };
  return (
    <div className="flex h-full flex-col gap-3 p-3 lg:flex-row lg:gap-4">
      <Barre profil={profil} recherche={recherche} suivi={suivi} page={page} aller={aller} modifier={filtrer} />
      {page === "cv" && <MesCv profil={profil} ouvrirOffre={ouvrirOffre} />}
      {page === "parcours" && <MonParcours profil={profil} etat={etat} />}
      {page === "agent" && <MonAgent profil={profil} ouvrirOffre={ouvrirOffre} />}
      {page === "offres" && <Offres profil={profil} etat={etat} suivi={suivi} noter={noter} {...choix} />}
    </div>
  );
}
