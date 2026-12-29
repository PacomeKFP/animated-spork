import { Tooltip } from "radix-ui";
import { useEffect, useState } from "react";
import App from "@/App";
import Dunes from "@/components/Dunes";
import Marque from "@/components/Marque";
import Progression from "@/components/Progression";
import { type Etat, enCours } from "@/lib/admin";
import { construire, type Espace, estEnCours, type Profil } from "@/lib/donnees";
import { synchroniser } from "@/lib/nuage";
import { appeler, JETON, relire } from "@/lib/session";

type Vue = { profil?: Profil; etat?: Etat; titre: string; detail: string };

const RYTHME = 2500;
const SANS_LIEN = { titre: "Lien personnel nécessaire", detail: "Ouvre l'application avec le lien complet qui t'a été envoyé." };

function decrire(espace: Espace): Vue {
  const { etat, contenu } = espace;
  const profil = contenu?.offres.length ? construire(espace, contenu) : undefined;
  if (enCours(etat)) return { profil, etat, titre: "Ton espace se prépare", detail: "Les offres s'affichent dès qu'elles sont comparées à ton CV." };
  if (etat.etape === "erreur") return { profil, etat, titre: "Préparation interrompue", detail: "Préviens la personne qui t'a envoyé ce lien." };
  return { profil, etat, titre: `Bonjour ${contenu?.nom ?? ""}`, detail: "Aucune offre ne correspond pour le moment." };
}

type Pouls = Pick<Espace, "etat" | "textes">;
const empreinte = ({ etat, textes }: Pouls) => JSON.stringify([etat.date, textes]);
const occupe = ({ etat, textes }: Pouls) => enCours(etat) || Object.values(textes).some(estEnCours);

function suivreEspace(montrer: (vue: Vue) => void) {
  let connue = "";
  let rythme = 0;
  const refuser = ({ message }: Error) => {
    if (connue) attendre();
    else montrer({ titre: "Accès impossible", detail: message });
  };
  const attendre = () => {
    clearTimeout(rythme);
    rythme = window.setTimeout(prendre, RYTHME);
  };
  const recevoir = (espace: Espace) => {
    if (!connue) synchroniser(espace.cle, espace.notes);
    connue = empreinte(espace);
    montrer(decrire(espace));
    if (occupe(espace)) attendre();
  };
  const lire = () => appeler<Espace>("/api/moi").then(recevoir, refuser);
  const prendre = () => appeler<Pouls>("/api/moi/etat").then((pouls) => (empreinte(pouls) === connue ? attendre() : lire()), refuser);
  lire();
  const arreter = relire(lire);
  return () => {
    clearTimeout(rythme);
    arreter();
  };
}

function useEspace() {
  const [vue, setVue] = useState<Vue>(JETON ? { titre: "", detail: "" } : SANS_LIEN);
  useEffect(() => (JETON ? suivreEspace(setVue) : undefined), []);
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
