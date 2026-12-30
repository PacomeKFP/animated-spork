import Progression from "@/components/Progression";
import Depart from "@/components/parcours/Depart";
import Informations from "@/components/parcours/Informations";
import Raconter from "@/components/parcours/Raconter";
import { type Etat, enCours } from "@/lib/admin";
import type { Profil } from "@/lib/donnees";

/** Tout ce que la personne dit d'elle, écrit ou dicté, rangé pour ses CV et ses formulaires. */
export default function MonParcours({ profil, etat }: { profil: Profil; etat: Etat }) {
  return (
    <main className="min-h-0 min-w-0 flex-1 animate-in overflow-y-auto pb-8 duration-300 fade-in-0">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <div className="space-y-5">
          <section className="carte space-y-4 p-5 lg:p-6">
            <h1 className="font-rond text-2xl font-bold">Mon parcours</h1>
            <Raconter />
          </section>
          <section className="carte space-y-4 bg-lilas-pale/60 p-5 lg:p-6">
            <Depart
              key={profil.objectif}
              objectif={profil.objectif}
              nom="Ce que je cherche maintenant"
              aide="Change ce texte ou joins un nouveau CV : les métiers et les offres repartent de là. Les CV déjà retouchés restent."
              action="Relancer la recherche"
              occupe={enCours(etat)}
            />
            {enCours(etat) && <Progression etat={etat} />}
          </section>
        </div>
        <Informations recits={profil.recits} />
      </div>
    </main>
  );
}
