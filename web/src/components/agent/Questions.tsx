import { useState } from "react";
import { Button } from "@/components/ui/button";
import ChampParle from "@/components/ui/champparle";
import { useAction } from "@/lib/admin";
import { ignorer, repondre } from "@/lib/agent";
import type { Question } from "@/lib/donnees";

function Reponse({ id, question, offre }: Question) {
  const [texte, ecrire] = useState("");
  const { occupe, message, lancer } = useAction();
  const agir = (action: () => Promise<void>) => () => lancer(() => action().then(() => ""));
  return (
    <li className="space-y-1 rounded-3xl bg-papier p-4 shadow-douce">
      <p className="px-1 text-[0.8125rem] text-douce">{offre}</p>
      <ChampParle nom={question} valeur={texte} changer={ecrire}>
        <Button taille="moyen" disabled={occupe || !texte.trim()} onClick={agir(() => repondre(id, texte.trim()))}>
          Répondre
        </Button>
        <Button genre="nu" taille="moyen" disabled={occupe} onClick={agir(() => ignorer(id))}>
          Ignorer
        </Button>
      </ChampParle>
      {message && <p className="px-1 text-sm text-argile-encre">{message}</p>}
    </li>
  );
}

export default function Questions({ questions }: { questions: Question[] }) {
  return (
    <section className="carte space-y-4 bg-lilas-pale/60 p-5 lg:p-6">
      <div>
        <h2 className="font-rond text-xl font-bold">Questions pour toi</h2>
        <p className="text-douce">Tes réponses rejoignent « Mon parcours » : on ne te les demandera qu'une fois.</p>
      </div>
      <ul className="space-y-3">
        {questions.map((question) => (
          <Reponse key={question.id} {...question} />
        ))}
      </ul>
    </section>
  );
}
