import { cn } from "cn";
import { ArrowUpRight, MapPin, X } from "lucide-react";
import { Outil } from "@/components/ui/champs";
import { Monogramme } from "@/components/ui/reperes";
import type { Contact, Offre } from "@/lib/donnees";
import { appeler, signaler } from "@/lib/session";

const GENRES: Record<Contact["genre"], string> = {
  annonce: "Dans l'annonce",
  publication: "Ont annoncé ce type de poste",
  recrutement: "Recrutement",
  equipe: "Équipe visée",
};

type Choix = { choisi?: string; choisir: (id: string) => void };

function Personne({ offre, contact, choisi, choisir }: Choix & { offre: Offre; contact: Contact }) {
  const { id, nom, role, preuve, lien, publication } = contact;
  const retirer = async () => {
    await appeler(`/api/moi/offres/${offre.id}/contacts/${id}`, "DELETE");
    await signaler();
  };
  return (
    <li className={cn("group flex items-start gap-1 rounded-2xl pr-1 transition", id === choisi ? "bg-lilas-pale" : "hover:bg-voile")}>
      <button type="button" aria-pressed={id === choisi} onClick={() => choisir(id)} className="flex min-w-0 flex-1 gap-3 p-2.5 text-left">
        <Monogramme nom={nom} className="rounded-full" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{nom}</span>
          <span className="line-clamp-2 text-sm text-douce">{role}</span>
          <span className="mt-0.5 flex items-start gap-1 text-[0.8125rem] text-mousse-encre">
            <MapPin className="mt-0.5 size-3.5 flex-none" /> {preuve}
          </span>
        </span>
      </button>
      <span className="flex flex-none pt-2">
        {(publication || lien) && (
          <Outil nom={publication ? "Voir sa publication" : "Voir son profil"} asChild>
            <a href={publication || lien} target="_blank" rel="noreferrer">
              <ArrowUpRight />
            </a>
          </Outil>
        )}
        <Outil
          nom="Retirer cette personne"
          onClick={retirer}
          className="opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100 max-lg:opacity-100"
        >
          <X />
        </Outil>
      </span>
    </li>
  );
}

export default function Personnes({ offre, ...choix }: Choix & { offre: Offre }) {
  return Object.entries(GENRES).map(([genre, titre]) => {
    const groupe = offre.contacts.liste.filter((contact) => contact.genre === genre);
    if (!groupe.length) return null;
    return (
      <section key={genre}>
        <h3 className="px-2.5 pb-1 font-rond font-bold">{titre}</h3>
        <ul className="space-y-0.5">
          {groupe.map((contact) => (
            <Personne key={contact.id} offre={offre} contact={contact} {...choix} />
          ))}
        </ul>
      </section>
    );
  });
}
