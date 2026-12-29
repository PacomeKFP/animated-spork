import { Check, ListChecks } from "lucide-react";
import { Texte } from "@/components/ui/champs";
import { controler } from "@/lib/controle";
import type { CvDocument } from "@/lib/cv";
import { useFiche } from "@/lib/memoire";

function Completer({ cv }: { cv: CvDocument }) {
  const points = controler(cv);
  if (!points.length)
    return (
      <p className="flex gap-2 rounded-3xl bg-mousse-pale p-4 text-sm text-mousse-encre">
        <Check className="size-4.5 flex-none" /> Coordonnées, dates et niveaux de langue sont renseignés.
      </p>
    );
  return (
    <section className="rounded-3xl bg-argile-pale p-4 text-sm">
      <h3 className="mb-2 flex items-center gap-2 font-rond font-bold text-argile-encre">
        <ListChecks className="size-4.5" /> À compléter
      </h3>
      <ul className="space-y-1.5">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </section>
  );
}

export default function APropos({ cv }: { cv: CvDocument }) {
  const [propos, ecrire] = useFiche("apropos", "");
  return (
    <div className="space-y-5">
      <Completer cv={cv} />
      <Texte
        nom="Ce que l'IA doit savoir de toi"
        valeur={propos}
        changer={ecrire}
        invite="Un projet absent du CV, ce que tu veux mettre en avant, ce que tu ne veux pas dire, le ton que tu préfères"
        aide="Ces notes et ton CV principal servent à adapter les textes et à noter les prochaines offres. Elles n'apparaissent pas sur le CV."
      />
    </div>
  );
}
