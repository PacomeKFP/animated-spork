import { cn } from "cn";
import { ChevronDown, RefreshCw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Bascule, Champ } from "@/components/ui/champs";
import { Monogramme, Puce } from "@/components/ui/reperes";
import { type Plateforme, type Plateformes as Toutes, useAction } from "@/lib/admin";
import { appeler } from "@/lib/session";

type Commun = { recharger: () => Promise<void> };

const GROUPES = [
  { genre: "catalogue", titre: "Catalogues complets", detail: "Leurs offres sont relevées chaque nuit" },
  { genre: "recherche", titre: "Recherches en direct", detail: "Consultées à chaque recherche" },
  {
    genre: "cle",
    titre: "Accès gratuit sur inscription",
    detail: "S'ouvrent avec une clé gratuite, à demander sur leur site. Exa cherche déjà sans clé, plus lentement.",
  },
];
const SANS_IDENTIFIANT = ["jooble", "exa"];
const nombre = (valeur: number) => valeur.toLocaleString("fr-FR");

function Acces({ plateforme, recharger }: Commun & { plateforme: Plateforme }) {
  const [acces, setAcces] = useState({ identifiant: plateforme.identifiant, secret: "" });
  const { occupe, message, lancer } = useAction();
  const enregistrer = () =>
    lancer(async () => {
      await appeler(`/api/admin/plateformes/${plateforme.cle}`, "PUT", { ...acces, active: true });
      await recharger();
      return "Accès enregistré.";
    });
  return (
    <div className="grid gap-4 pt-4 sm:grid-cols-2">
      {!SANS_IDENTIFIANT.includes(plateforme.cle) && (
        <Champ nom="Identifiant" valeur={acces.identifiant} changer={(identifiant) => setAcces({ ...acces, identifiant })} />
      )}
      <Champ
        nom="Clé secrète"
        type="password"
        valeur={acces.secret}
        changer={(secret) => setAcces({ ...acces, secret })}
        aide={plateforme.ouverte ? "Laisse vide pour garder la clé enregistrée" : "Enregistrée chiffrée, elle ne sera plus affichée"}
      />
      <div className="flex items-center gap-3 sm:col-span-2">
        <Button taille="moyen" disabled={occupe} onClick={enregistrer}>
          Enregistrer
        </Button>
        <p className="text-sm text-douce">{message}</p>
      </div>
    </div>
  );
}

function Ligne({ plateforme, recharger }: Commun & { plateforme: Plateforme }) {
  const { cle, genre, nom, site, volume, lues, active, identifiant, ouverte } = plateforme;
  const [depliee, deplier] = useState(false);
  const basculer = async (choix: boolean) => {
    await appeler(`/api/admin/plateformes/${cle}`, "PUT", { active: choix, identifiant, secret: "" });
    await recharger();
  };
  return (
    <li className="rounded-3xl bg-voile/60 p-3.5">
      <div className="flex items-center gap-3">
        <Monogramme nom={nom} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{nom}</p>
          <p className="truncate text-[0.8125rem] text-douce">{volume ? `${nombre(volume)} offres${lues ? `, ${nombre(lues)} lues en entier` : ""}` : site}</p>
        </div>
        {genre === "cle" && !ouverte ? (
          <Button genre="nu" taille="moyen" aria-expanded={depliee} onClick={() => deplier(!depliee)}>
            Clé <ChevronDown className={cn("transition-transform", depliee && "rotate-180")} />
          </Button>
        ) : (
          <Bascule nom={<span className="sr-only">{nom}</span>} actif={active} changer={basculer} />
        )}
      </div>
      {depliee && <Acces plateforme={plateforme} recharger={recharger} />}
    </li>
  );
}

function Tete({ plateformes: { ouvertes, date }, recharger }: Commun & { plateformes: Toutes }) {
  const { occupe, message, lancer } = useAction();
  const total = ouvertes.reduce((somme, { volume, active }) => somme + (active ? (volume ?? 0) : 0), 0);
  const relever = () =>
    lancer(async () => {
      await appeler("/api/admin/catalogue", "POST");
      await recharger();
      return "Relevé lancé.";
    });
  return (
    <section className="carte flex flex-wrap items-center gap-5 bg-linear-to-br from-mousse-pale to-papier p-6">
      <div className="flex-1 basis-72">
        <h2 className="font-rond text-2xl font-bold">{total ? `${nombre(total)} offres au catalogue` : "Plateformes d'offres"}</h2>
        <p className="mt-1 text-douce">
          {date ? `Relevé du ${new Date(date * 1000).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })}` : "Premier relevé à venir"}
        </p>
        <p className="text-sm">{message}</p>
      </div>
      <Button genre="doux" disabled={occupe} onClick={relever}>
        <RefreshCw /> Relever maintenant
      </Button>
    </section>
  );
}

export default function Plateformes({ plateformes, recharger }: Commun & { plateformes: Toutes }) {
  return (
    <>
      <Tete plateformes={plateformes} recharger={recharger} />
      {GROUPES.map(({ genre, titre, detail }) => (
        <section key={genre} className="carte p-6">
          <h3 className="font-rond text-xl font-bold">{titre}</h3>
          <p className="mt-0.5 mb-4 text-sm text-douce">{detail}</p>
          <ul className="grid gap-2.5 md:grid-cols-2">
            {plateformes.ouvertes
              .filter((plateforme) => plateforme.genre === genre)
              .map((plateforme) => (
                <Ligne key={plateforme.cle} plateforme={plateforme} recharger={recharger} />
              ))}
          </ul>
        </section>
      ))}
      <section className="carte p-6">
        <h3 className="font-rond text-xl font-bold">Plateformes à consulter soi-même</h3>
        <p className="mt-0.5 mb-4 text-sm text-douce">
          Une annonce repérée chez elles peut être collée depuis la page Personnes. Les stages de HelloWork arrivent par 1jeune1solution.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {plateformes.fermees.map((nom) => (
            <Puce key={nom}>{nom}</Puce>
          ))}
        </div>
      </section>
    </>
  );
}
