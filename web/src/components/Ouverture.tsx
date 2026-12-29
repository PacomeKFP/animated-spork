import { Tooltip } from "radix-ui";
import { useEffect, useState } from "react";
import App from "@/App";
import Dunes from "@/components/Dunes";
import Marque from "@/components/Marque";
import Progression from "@/components/Progression";
import { type Etat, enCours } from "@/lib/admin";
import { type Contenu, construire, type Profil } from "@/lib/donnees";
import type { Fiche } from "@/lib/memoire";
import { synchroniser } from "@/lib/nuage";
import { appeler, JETON, relire } from "@/lib/session";
import type { Theme } from "@/lib/styles";

type Espace = { cle: string; etat: Etat; contenu: Contenu | null; notes: Record<string, Fiche>; themes: Theme[] };
type Vue = { profil?: Profil; etat?: Etat; titre: string; detail: string };

const RYTHME = 2500;
const SANS_LIEN = { titre: "Lien personnel nécessaire", detail: "Ouvre l'application avec le lien complet qui t'a été envoyé." };

function decrire({ cle, etat, contenu, themes }: Espace): Vue {
  const profil = contenu?.offres.length ? construire(cle, themes, contenu) : undefined;
  if (enCours(etat)) return { profil, etat, titre: "Ton espace se prépare", detail: "Les offres s'affichent dès qu'elles sont comparées à ton CV." };
  if (etat.etape === "erreur") return { profil, etat, titre: "Préparation interrompue", detail: "Préviens la personne qui t'a envoyé ce lien." };
  return { profil, etat, titre: `Bonjour ${contenu?.nom ?? ""}`, detail: "Aucune offre ne correspond pour le moment." };
}

function useEspace() {
  const [vue, setVue] = useState<Vue>(JETON ? { titre: "", detail: "" } : SANS_LIEN);
  useEffect(() => {
    if (!JETON) return;
    let date = -1;
    let rythme = 0;
    const recevoir = (espace: Espace) => {
      if (date < 0) synchroniser(espace.cle, espace.notes);
      if (espace.etat.date !== date) setVue(decrire(espace));
      date = espace.etat.date;
      if (enCours(espace.etat)) rythme = window.setTimeout(demander, RYTHME);
    };
    const refuser = ({ message }: Error) => {
      if (date < 0) setVue({ titre: "Accès impossible", detail: message });
      else rythme = window.setTimeout(demander, RYTHME);
    };
    const demander = () => appeler<Espace>("/api/moi").then(recevoir, refuser);
    demander();
    const arreter = relire(demander);
    return () => {
      clearTimeout(rythme);
      arreter();
    };
  }, []);
  return vue;
}

export default function Ouverture() {
  const { profil, etat, titre, detail } = useEspace();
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
      </div>
    </main>
  );
}
