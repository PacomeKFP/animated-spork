import { KeyRound, Unplug } from "lucide-react";
import { useState } from "react";
import Installer from "@/components/agent/Installer";
import Confirmation from "@/components/Confirmation";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/admin";
import { creerCle, dater, retirerCle } from "@/lib/agent";
import type { Agent } from "@/lib/donnees";

const POUVOIRS = [
  "Lire tes offres, ton parcours et tes contacts",
  "Adapter tes CV ; ta version reste dans « Mes CV »",
  "Remplir les formulaires avec toi et te demander ce qui manque",
  "Attendre ton accord avant chaque envoi",
];

function Acces({ acces, creer, occupe }: Pick<Agent, "acces"> & { creer: () => void; occupe: boolean }) {
  if (!acces)
    return (
      <Button disabled={occupe} onClick={creer}>
        <KeyRound /> Créer ma clé d'accès
      </Button>
    );
  return (
    <div className="space-y-3">
      <p className="rounded-2xl bg-mousse-pale px-4 py-3 text-[0.9375rem] text-mousse-encre">
        {acces.vu ? `Connecté, vu le ${dater(acces.vu * 1000)}` : `Clé créée le ${dater(acces.cree * 1000)}, pas encore utilisée`}
      </p>
      <div className="flex flex-wrap gap-2">
        <Confirmation titre="Créer une nouvelle clé ?" detail="L'ancienne cessera de fonctionner tout de suite." action="Créer" confirmer={creer}>
          <Button genre="doux" taille="moyen" disabled={occupe}>
            <KeyRound /> Nouvelle clé
          </Button>
        </Confirmation>
        <Confirmation titre="Retirer l'accès ?" detail="Ton agent ne pourra plus rien lire ni changer ici." action="Retirer" confirmer={retirerCle}>
          <Button genre="danger" taille="moyen">
            <Unplug /> Retirer l'accès
          </Button>
        </Confirmation>
      </div>
    </div>
  );
}

export default function Connexion({ agent }: { agent: Agent }) {
  const [cle, montrer] = useState("");
  const { occupe, message, lancer } = useAction();
  const creer = () =>
    lancer(async () => {
      montrer(await creerCle());
      return "";
    });
  return (
    <section className="carte space-y-5 p-5 lg:p-6">
      <div className="space-y-2">
        <h1 className="font-rond text-2xl font-bold">Mon agent</h1>
        <p className="text-douce text-pretty">Connecte Claude, ou un autre agent compatible MCP, à ton espace. Il pourra :</p>
        <ul className="list-disc space-y-1 pl-5 text-[0.9375rem] marker:text-argile">
          {POUVOIRS.map((pouvoir) => (
            <li key={pouvoir}>{pouvoir}</li>
          ))}
        </ul>
      </div>
      {cle ? <Installer adresse={agent.adresse} cle={cle} /> : <Acces acces={agent.acces} creer={creer} occupe={occupe} />}
      {message && <p className="text-sm text-argile-encre">{message}</p>}
      <p className="border-t pt-4 text-sm text-douce text-pretty">
        Les formulaires rencontrés sont décrits sans tes réponses. Ces descriptions serviront à remplir les prochains plus vite, puis sans Claude.
      </p>
    </section>
  );
}
