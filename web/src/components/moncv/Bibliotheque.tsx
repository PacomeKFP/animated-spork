import CartePrincipale from "@/components/moncv/CartePrincipale";
import { CarteLibre, CarteOffre } from "@/components/moncv/Cartes";
import Importer from "@/components/moncv/Importer";
import { lireCv, useClasseur } from "@/lib/classeur";
import type { CvDocument } from "@/lib/cv";
import type { Profil } from "@/lib/donnees";

type Props = { profil: Profil; principal: CvDocument; ouvrir: (cle: string) => void; ouvrirOffre: (id: string) => void };

const GRILLE = "grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

/** Tous les CV de la personne : le principal, ses copies rangées et ceux retouchés pour une offre. */
export default function Bibliotheque({ profil, principal, ouvrir, ouvrirOffre }: Props) {
  const libres = useClasseur();
  const retouchees = profil.offres.filter(({ id }) => lireCv(`cv-${id}`));
  return (
    <main className="min-h-0 min-w-0 flex-1 animate-in overflow-y-auto pb-8 duration-300 fade-in-0">
      <div className="mx-auto max-w-6xl space-y-8">
        <CartePrincipale principal={principal} offres={profil.offres.length} retouchees={retouchees.length} ouvrir={ouvrir} />
        <section className="space-y-4">
          <h2 className="px-2 font-rond text-xl font-bold">Autres CV</h2>
          <div className={GRILLE}>
            {libres.map((dossier) => (
              <CarteLibre key={dossier.cle} dossier={dossier} principal={principal} ouvrir={ouvrir} />
            ))}
            <Importer ouvrir={ouvrir} />
          </div>
        </section>
        {retouchees.length > 0 && (
          <section className="space-y-4">
            <h2 className="px-2 font-rond text-xl font-bold">CV retouchés pour une offre</h2>
            <div className={GRILLE}>
              {retouchees.map((offre) => (
                <CarteOffre key={offre.id} offre={offre} ouvrir={ouvrirOffre} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
