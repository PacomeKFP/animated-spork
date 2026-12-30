import { ArrowUpRight, Search } from "lucide-react";
import { useEffect, useState } from "react";
import Attente from "@/components/Attente";
import Courrier from "@/components/contacts/Courrier";
import Personnes from "@/components/contacts/Personnes";
import { Button } from "@/components/ui/button";
import type { Offre, Profil } from "@/lib/donnees";
import { appeler, signaler } from "@/lib/session";
import { useTravail } from "@/lib/travaux";

const DETAIL = "Seules les personnes en poste aujourd'hui dans l'entreprise, à moins de 50 km de l'offre, sont gardées.";

/** La recherche part seule la première fois que l'onglet s'ouvre. */
function useRecherche({ id, contacts: { date } }: Offre) {
  const { lancer, ...travail } = useTravail(`contacts-${id}`);
  const chercher = () =>
    lancer(async () => {
      await appeler(`/api/moi/offres/${id}/contacts`, "POST");
      await signaler();
      return "";
    });
  useEffect(() => {
    if (!date && !travail.depuis) chercher();
  });
  return { ...travail, chercher };
}

function SurLinkedin({ offre }: { offre: Offre }) {
  const mots = encodeURIComponent(`recrutement ${offre.entreprise} ${offre.lieu.split(",")[0]}`);
  return (
    <Button asChild genre="doux" taille="moyen">
      <a href={`https://www.linkedin.com/search/results/people/?keywords=${mots}`} target="_blank" rel="noreferrer">
        Chercher sur LinkedIn <ArrowUpRight />
      </a>
    </Button>
  );
}

export default function Contacts({ profil, offre }: { profil: Profil; offre: Offre }) {
  const { occupe, depuis, message, chercher } = useRecherche(offre);
  const [choisi, choisir] = useState("");
  const { liste } = offre.contacts;
  const contact = liste.find(({ id }) => id === choisi) ?? liste[0];
  const vide = !occupe && !liste.length;
  return (
    <div className="@container mx-auto max-w-5xl">
      <div className="grid items-start gap-6 @3xl:grid-cols-2">
        <div className="space-y-5">
          {occupe && <Attente titre={`Recherche de personnes chez ${offre.entreprise}`} detail={DETAIL} depuis={depuis} />}
          {vide && (
            <p className="rounded-3xl bg-voile p-5 text-pretty">
              {message || "Aucune personne vérifiée pour cette offre, ni dans l'annonce, ni près du poste."}
            </p>
          )}
          <Personnes offre={offre} choisi={contact?.id} choisir={choisir} />
          <div className="flex flex-wrap gap-2">
            {vide && (
              <Button genre="doux" taille="moyen" onClick={chercher}>
                <Search /> Chercher encore
              </Button>
            )}
            <SurLinkedin offre={offre} />
          </div>
        </div>
        {profil.principal && <Courrier key={contact?.id ?? ""} offre={offre} principal={profil.principal} contact={contact} />}
      </div>
    </div>
  );
}
