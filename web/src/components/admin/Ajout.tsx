import { LoaderCircle, Upload } from "lucide-react";
import { useState } from "react";
import Dunes from "@/components/Dunes";
import { Button } from "@/components/ui/button";
import { Champ, Choix } from "@/components/ui/champs";
import { useAction } from "@/lib/admin";
import { donnerStyle } from "@/lib/apparence";
import { enOptions } from "@/lib/options";
import { appeler } from "@/lib/session";

const ACCORDS = enOptions({ neutre: "Neutre", féminin: "Féminin", masculin: "Masculin" });

async function envoyer(fichiers: File[], objectif: string, accord: string) {
  const sansStyle: string[] = [];
  for (const fichier of fichiers) {
    const formulaire = new FormData();
    formulaire.set("fichier", fichier);
    formulaire.set("objectif", objectif);
    formulaire.set("accord", accord);
    const cle = await appeler<string>("/api/admin/personnes", "POST", formulaire).catch((echec: Error) => {
      throw new Error(`${fichier.name} : ${echec.message}`);
    });
    await donnerStyle(cle, fichier).catch(() => sansStyle.push(fichier.name));
  }
  return sansStyle.length ? ` Thème standard pour ${sansStyle.join(", ")} : le style se relève sur un PDF lisible.` : "";
}

function Depot({ fichiers, choisir }: { fichiers: File[]; choisir: (fichiers: File[]) => void }) {
  return (
    <label
      onDragOver={(evenement) => evenement.preventDefault()}
      onDrop={(evenement) => {
        evenement.preventDefault();
        choisir([...evenement.dataTransfer.files]);
      }}
      className="flex min-h-28 cursor-pointer items-center gap-5 rounded-3xl border border-dashed border-lilas bg-papier/80 px-6 py-5 transition hover:bg-papier hover:shadow-douce"
    >
      <span className="grid size-13 flex-none place-items-center rounded-full bg-lilas-pale text-lilas-encre">
        <Upload className="size-5" />
      </span>
      <span>
        <span className="block font-medium">{fichiers.map(({ name }) => name).join(", ") || "Déposer un ou plusieurs CV"}</span>
        <span className="block text-sm text-douce">Un espace par fichier PDF, DOCX ou TXT, avec le style du CV pour les PDF.</span>
      </span>
      <input type="file" multiple accept=".pdf,.docx,.txt" className="sr-only" onChange={({ target }) => choisir([...(target.files ?? [])])} />
    </label>
  );
}

export default function Ajout({ recharger }: { recharger: () => Promise<void> }) {
  const [fichiers, choisir] = useState<File[]>([]);
  const [objectif, setObjectif] = useState("");
  const [accord, setAccord] = useState("neutre");
  const { occupe, message, lancer } = useAction();
  const creer = () =>
    lancer(async () => {
      const remarque = await envoyer(fichiers, objectif, accord);
      choisir([]);
      setObjectif("");
      await recharger();
      return `L'espace est créé et son lien fonctionne déjà.${remarque}`;
    });
  return (
    <section className="carte relative overflow-hidden bg-lilas-pale p-6 pb-20">
      <Dunes />
      <div className="relative space-y-4">
        <h2 className="font-rond text-2xl font-bold">Nouvelle personne</h2>
        <Depot fichiers={fichiers} choisir={choisir} />
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <Champ nom="Recherche visée" valeur={objectif} changer={setObjectif} invite="Stage de 6 mois en audit, Île-de-France, dès mars" />
          <Choix nom="Accord dans les textes" options={ACCORDS} valeur={accord} changer={setAccord} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button disabled={occupe || !fichiers.length} onClick={creer}>
            {occupe && <LoaderCircle className="animate-spin" />} {occupe ? "Envoi du CV" : "Créer l'espace"}
          </Button>
          <p role="status" className="text-sm">
            {message}
          </p>
        </div>
      </div>
    </section>
  );
}
