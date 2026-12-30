import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import Depot from "@/components/admin/Depot";
import Dunes from "@/components/Dunes";
import { Button } from "@/components/ui/button";
import ChampParle from "@/components/ui/champparle";
import { Champ, Choix } from "@/components/ui/champs";
import Onglets from "@/components/ui/onglets";
import { useAction } from "@/lib/admin";
import { joindreCv } from "@/lib/importation";
import { enOptions } from "@/lib/options";
import { appeler } from "@/lib/session";

const ACCORDS = enOptions({ neutre: "Neutre", féminin: "Féminin", masculin: "Masculin" });
const MANIERES = { cv: "Avec un CV", recit: "Avec un récit" };
const VIERGE = { nom: "", recit: "", objectif: "", accord: "neutre" };
type Fiche = typeof VIERGE;

const creer = (formulaire: FormData) => appeler<string>("/api/admin/personnes", "POST", formulaire);

function remplir(champs: Partial<Fiche>) {
  const formulaire = new FormData();
  for (const [nom, valeur] of Object.entries(champs)) formulaire.set(nom, valeur);
  return formulaire;
}

/** Un espace par fichier ; un PDF garde sa mise en page exacte. */
async function envoyer(fichiers: File[], { objectif, accord }: Fiche) {
  const recomposes: string[] = [];
  for (const fichier of fichiers) {
    const formulaire = remplir({ objectif, accord });
    if (!(await joindreCv(formulaire, fichier))) recomposes.push(fichier.name);
    await creer(formulaire).catch((echec: Error) => {
      throw new Error(`${fichier.name} : ${echec.message}`);
    });
  }
  return recomposes.length ? ` Mise en page recomposée pour ${recomposes.join(", ")} : seul un PDF lisible se reproduit à l'identique.` : "";
}

type Props = { fiche: Fiche; noter: (morceau: Partial<Fiche>) => void };

function Recit({ fiche, noter }: Props) {
  return (
    <>
      <Champ nom="Prénom et nom" valeur={fiche.nom} changer={(nom) => noter({ nom })} />
      <ChampParle
        grand
        nom="Parcours et recherche"
        valeur={fiche.recit}
        changer={(recit) => noter({ recit })}
        invite="Études, expériences, compétences, métier visé, lieu, dates, motivations"
        aide="À écrire ou à dicter ensemble. Laisse vide pour que la personne se présente elle-même depuis son lien."
      />
    </>
  );
}

function Recherche({ fiche, noter }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
      <Champ
        nom="Recherche visée"
        valeur={fiche.objectif}
        changer={(objectif) => noter({ objectif })}
        invite="Stage de 6 mois en audit, Île-de-France, dès mars"
      />
      <Choix nom="Accord dans les textes" options={ACCORDS} valeur={fiche.accord} changer={(accord) => noter({ accord })} />
    </div>
  );
}

function useCreation(recharger: () => Promise<void>) {
  const [maniere, choisir] = useState("cv");
  const [fichiers, deposer] = useState<File[]>([]);
  const [fiche, remplacer] = useState(VIERGE);
  const { occupe, message, lancer } = useAction();
  const noter = (morceau: Partial<Fiche>) => remplacer((avant) => ({ ...avant, ...morceau }));
  const parCv = maniere === "cv";
  const ajouter = () =>
    lancer(async () => {
      const remarque = parCv ? await envoyer(fichiers, fiche) : await creer(remplir(fiche)).then(() => "");
      deposer([]);
      remplacer(VIERGE);
      await recharger();
      return `L'espace est créé et son lien fonctionne déjà.${remarque}`;
    });
  const pret = parCv ? fichiers.length > 0 : fiche.nom.trim().length > 1;
  return { maniere, choisir, fichiers, deposer, fiche, noter, occupe, message, ajouter, pret };
}

export default function Ajout({ recharger }: { recharger: () => Promise<void> }) {
  const { maniere, choisir, fichiers, deposer, fiche, noter, occupe, message, ajouter, pret } = useCreation(recharger);
  return (
    <section className="carte relative overflow-hidden bg-lilas-pale p-6 pb-20">
      <Dunes />
      <div className="relative space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-rond text-2xl font-bold">Nouvelle personne</h2>
          <Onglets nom="Point de départ" valeur={maniere} options={MANIERES} choisir={choisir} className="bg-papier/70" />
        </div>
        {maniere === "cv" ? <Depot fichiers={fichiers} choisir={deposer} /> : <Recit fiche={fiche} noter={noter} />}
        <Recherche fiche={fiche} noter={noter} />
        <div className="flex flex-wrap items-center gap-4">
          <Button disabled={occupe || !pret} onClick={ajouter}>
            {occupe && <LoaderCircle className="animate-spin" />} {occupe ? "Création de l'espace" : "Créer l'espace"}
          </Button>
          <p role="status" className="text-sm">
            {message}
          </p>
        </div>
      </div>
    </section>
  );
}
