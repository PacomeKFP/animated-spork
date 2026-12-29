import { ArrowUpRight } from "lucide-react";
import Copier from "@/components/Copier";
import { Monogramme } from "@/components/ui/reperes";
import type { Contact, Offre } from "@/lib/donnees";

const TYPES = { recrutement: "Recrutement", equipe: "Équipe et métier", stage: "Stage ou alternance dans l'équipe" };

function Personne({ contact }: { contact: Contact }) {
  return (
    <li>
      <a href={contact.lien} target="_blank" rel="noreferrer" className="group flex items-center gap-3.5 rounded-2xl px-2 py-2.5 transition hover:bg-voile">
        <Monogramme nom={contact.nom} className="rounded-full" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium">{contact.nom}</span>
          <span className="block text-sm text-douce">{contact.role}</span>
        </span>
        <span className="flex flex-none items-center gap-1 text-sm text-lilas-encre">
          Profil <ArrowUpRight className="size-4" />
        </span>
      </a>
    </li>
  );
}

function Personnes({ contacts }: { contacts: Contact[] }) {
  return Object.entries(TYPES).map(([type, nom]) => {
    const groupe = contacts.filter((contact) => contact.type === type);
    if (!groupe.length) return null;
    return (
      <section key={type}>
        <h3 className="font-rond font-bold">{nom}</h3>
        <ul className="-mx-2 mt-1">
          {groupe.map((contact) => (
            <Personne key={contact.lien} contact={contact} />
          ))}
        </ul>
      </section>
    );
  });
}

function Recherches({ offre }: { offre: Offre }) {
  const lien = (mots: string) => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(mots)}`;
  const recherches = [
    { nom: `Recrutement chez ${offre.entreprise}`, mots: `recrutement stage ${offre.entreprise}` },
    { nom: "Personnes au même métier", mots: `${offre.titre_cv.replace(/^stage\s+/i, "")} ${offre.entreprise}` },
  ];
  return (
    <section>
      <h3 className="mb-3 font-rond font-bold">Recherche sur LinkedIn</h3>
      <div className="flex flex-wrap gap-2">
        {recherches.map(({ nom, mots }) => (
          <a
            key={nom}
            href={lien(mots)}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-10 items-center gap-1.5 rounded-full px-4 text-sm ring-1 ring-trait transition hover:bg-voile"
          >
            {nom} <ArrowUpRight className="size-4" />
          </a>
        ))}
      </div>
    </section>
  );
}

export default function Contacts({ offre }: { offre: Offre }) {
  const note = offre.contacts.length
    ? "Profils publics repérés chez l'employeur. Aucun n'est confirmé comme auteur de l'annonce : vérifier le poste avant d'écrire."
    : "Aucune personne repérée pour cette entreprise. Les recherches ci-dessous partent de l'intitulé de l'offre.";
  return (
    <div className="max-w-2xl space-y-8">
      <p className="text-douce">{note}</p>
      <Personnes contacts={offre.contacts} />
      <section>
        <h3 className="mb-3 font-rond font-bold">Message d'approche</h3>
        <p className="mb-3 rounded-3xl rounded-bl-lg bg-lilas-pale p-5 leading-relaxed">{offre.message}</p>
        <Copier texte={offre.message} nom="Copier le message" />
      </section>
      <Recherches offre={offre} />
    </div>
  );
}
