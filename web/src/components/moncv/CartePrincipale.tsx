import { Check, ListChecks, PenLine } from "lucide-react";
import Miniature from "@/components/cv/Miniature";
import Exporter from "@/components/editeur/Exporter";
import { Button } from "@/components/ui/button";
import { PRINCIPAL, useCvGarde } from "@/lib/classeur";
import { controler } from "@/lib/controle";
import type { CvDocument } from "@/lib/cv";

function Completer({ cv }: { cv: CvDocument }) {
  const points = controler(cv);
  if (!points.length)
    return (
      <p className="flex gap-2 text-sm text-mousse-encre">
        <Check className="size-4.5 flex-none" /> Rien ne manque dans ce CV.
      </p>
    );
  return (
    <div className="rounded-3xl bg-argile-pale p-4 text-sm">
      <h3 className="mb-1.5 flex items-center gap-2 font-rond font-bold text-argile-encre">
        <ListChecks className="size-4.5" /> À compléter
      </h3>
      <ul className="space-y-1">
        {points.slice(0, 5).map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </div>
  );
}

type Props = { principal: CvDocument; offres: number; retouchees: number; ouvrir: (cle: string) => void };

export default function CartePrincipale({ principal, offres, retouchees, ouvrir }: Props) {
  const cv = useCvGarde(PRINCIPAL) ?? principal;
  const suivent = offres - retouchees;
  const base = suivent > 1 ? `Les CV de ${suivent} offres partent de lui` : "Les CV de tes offres partent de lui";
  const autres = retouchees > 1 ? `Les ${retouchees} CV déjà retouchés gardent leur version.` : retouchees ? "Le CV déjà retouché garde sa version." : "";
  return (
    <section className="carte grid gap-6 p-5 sm:grid-cols-[minmax(0,15rem)_1fr] lg:p-6">
      <button type="button" aria-label="Modifier le CV principal" onClick={() => ouvrir(PRINCIPAL)} className="group block">
        <Miniature cv={cv} className="shadow-douce transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-haute" />
      </button>
      <div className="space-y-4 self-center">
        <div>
          <h1 className="font-rond text-2xl font-bold">CV principal</h1>
          <p className="mt-1 max-w-prose text-douce text-pretty">
            {base} : une correction faite ici s'y retrouve aussitôt. {autres}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => ouvrir(PRINCIPAL)}>
            <PenLine /> Modifier
          </Button>
          <Exporter cv={cv} fichier="Principal" />
        </div>
        <Completer cv={cv} />
      </div>
    </section>
  );
}
