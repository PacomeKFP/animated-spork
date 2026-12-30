import { Tooltip } from "radix-ui";
import { useEffect, useState } from "react";
import App from "@/App";
import Dunes from "@/components/Dunes";
import Marque from "@/components/Marque";
import Progression from "@/components/Progression";
import Depart from "@/components/parcours/Depart";
import { type Etat, enCours } from "@/lib/admin";
import { construire, type Espace, type Profil } from "@/lib/donnees";
import { suivreEspace } from "@/lib/espace";
import { JETON } from "@/lib/session";

type Vue = { profil?: Profil; etat?: Etat; objectif?: string; titre: string; detail: string };

const SANS_LIEN = { titre: "Lien personnel nécessaire", detail: "Ouvre l'application avec le lien complet qui t'a été envoyé." };

function decrire(espace: Espace): Vue {
  const { etat, contenu, objectif } = espace;
  const profil = contenu?.offres.length ? construire(espace, contenu) : undefined;
  if (etat.etape === "accueil")
    return { etat, objectif, titre: "Bienvenue", detail: "Parle de toi et de ce que tu cherches : tes offres et ton CV partiront de là." };
  if (enCours(etat)) return { profil, etat, titre: "Ton espace se prépare", detail: "Les premières offres arrivent." };
  if (etat.etape === "erreur")
    return { profil, etat, objectif, titre: "Préparation interrompue", detail: "Relance-la ici, ou préviens la personne qui t'a envoyé ce lien." };
  return { profil, etat, objectif, titre: `Bonjour ${contenu?.nom ?? ""}`, detail: "Aucune offre ne correspond pour le moment. Élargis ta recherche." };
}

function useEspace() {
  const [vue, setVue] = useState<Vue>(JETON ? { titre: "", detail: "" } : SANS_LIEN);
  useEffect(() => {
    if (!JETON) return;
    return suivreEspace(
      (espace) => setVue(decrire(espace)),
      (detail) => setVue({ titre: "Accès impossible", detail }),
    );
  }, []);
  return vue;
}

export default function Ouverture() {
  const { profil, etat, objectif, titre, detail } = useEspace();
  if (profil && etat)
    return (
      <Tooltip.Provider delayDuration={250}>
        <App profil={profil} etat={etat} />
      </Tooltip.Provider>
    );
  return (
    <main className="relative grid h-full place-content-center gap-6 overflow-hidden px-6">
      <Dunes />
      <div className="carte relative w-[min(34rem,calc(100vw-3rem))] space-y-5 p-7">
        <Marque sousTitre="Offres, CV et suivi" />
        <div>
          <h1 className="font-rond text-2xl font-bold">{titre || "Ouverture de ton espace"}</h1>
          <p className="mt-1 text-douce">{detail}</p>
        </div>
        {etat && enCours(etat) && <Progression etat={etat} className="bg-voile/60" />}
        {objectif !== undefined && (
          <Depart
            objectif={objectif}
            nom="Ton parcours et ta recherche"
            aide="Écris ou dicte, en français ou en anglais. Un CV aide, sans être obligatoire."
            action="Trouver mes offres"
          />
        )}
      </div>
    </main>
  );
}
