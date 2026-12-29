import type { ComponentType } from "react";
import Affinite from "@/components/offres/Affinite";
import Annonce from "@/components/offres/Annonce";
import Contacts from "@/components/offres/Contacts";
import CvAdapte from "@/components/offres/CvAdapte";
import Titre, { Actions, type Navigation } from "@/components/offres/Titre";
import Onglets from "@/components/ui/onglets";
import type { Offre, Profil } from "@/lib/donnees";
import { usePreference } from "@/lib/preference";

const ONGLETS = { affinite: "Affinité", cv: "CV adapté", annonce: "Annonce", contacts: "Contacts" };
const VUES: Record<string, ComponentType<{ profil: Profil; offre: Offre }>> = { affinite: Affinite, cv: CvAdapte, annonce: Annonce, contacts: Contacts };

export default function Detail({ profil, ...navigation }: Navigation & { profil: Profil }) {
  const [vue, choisir] = usePreference("vue-offre", "affinite");
  const { offre } = navigation;
  const Vue = VUES[vue];
  return (
    <article className="carte flex h-full flex-col overflow-hidden">
      <Titre {...navigation} />
      <Onglets nom="Vues de l'offre" valeur={vue} options={ONGLETS} choisir={choisir} className="mx-4 flex-none lg:mx-6" />
      <div
        key={`${vue}-${offre.id}`}
        role="tabpanel"
        data-defile
        className="min-h-0 flex-1 animate-in overflow-y-auto px-4 py-5 duration-200 fade-in-0 lg:px-6"
      >
        <Vue profil={profil} offre={offre} />
      </div>
      <Actions {...navigation} className="flex flex-none gap-2 border-t px-4 py-2.5 md:hidden" />
    </article>
  );
}
