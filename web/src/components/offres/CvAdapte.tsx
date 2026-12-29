import { Maximize2, TriangleAlert } from "lucide-react";
import { Dialog } from "radix-ui";
import Editeur from "@/components/editeur/Editeur";
import Page from "@/components/editeur/Page";
import Telecharger from "@/components/editeur/Telecharger";
import Redaction from "@/components/offres/Redaction";
import { Button } from "@/components/ui/button";
import type { Cv } from "@/lib/cv";
import type { Offre, Profil } from "@/lib/donnees";
import { useCv } from "@/lib/edition";

function Verifier({ vigilance }: Pick<Offre, "vigilance">) {
  if (!vigilance.length) return null;
  return (
    <section className="rounded-3xl bg-argile-pale p-4 text-sm">
      <h3 className="mb-1.5 flex items-center gap-2 font-rond font-bold text-argile-encre">
        <TriangleAlert className="size-4" /> À vérifier pour cette offre
      </h3>
      <ul className="space-y-1">
        {vigilance.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </section>
  );
}

function Adapte({ profil, source, offre }: { profil: Profil; source: Cv; offre: Offre }) {
  const edition = useCv(profil, source, offre);
  return (
    <Dialog.Root>
      <div className="mx-auto max-w-4xl space-y-4">
        <Redaction offre={offre} edition={edition} />
        <div className="flex flex-wrap items-center gap-2">
          <p className="flex-1 basis-40 text-sm text-douce">Clique dans la page pour la modifier.</p>
          <Dialog.Trigger asChild>
            <Button genre="doux" taille="moyen">
              <Maximize2 /> Thème et rubriques
            </Button>
          </Dialog.Trigger>
          <Telecharger cv={edition.cv} fichier={offre.entreprise} className="h-9" />
        </div>
        <Page edition={edition} className="sur-place" />
        <Verifier vigilance={offre.vigilance} />
      </div>
      <Dialog.Portal>
        <Editeur edition={edition} entreprise={offre.entreprise} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function CvAdapte({ profil, offre }: { profil: Profil; offre: Offre }) {
  if (profil.cv) return <Adapte profil={profil} source={profil.cv} offre={offre} />;
  return <p className="rounded-3xl bg-voile p-5 text-douce">Ton CV est en cours de mise en forme. Il s'affichera ici dans un instant.</p>;
}
