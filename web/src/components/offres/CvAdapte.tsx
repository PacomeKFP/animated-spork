import { Maximize2, TriangleAlert } from "lucide-react";
import { Dialog } from "radix-ui";
import Editeur from "@/components/editeur/Editeur";
import Exporter from "@/components/editeur/Exporter";
import Page from "@/components/editeur/Page";
import Origine from "@/components/offres/Origine";
import Redaction from "@/components/offres/Redaction";
import { Button } from "@/components/ui/button";
import type { CvDocument } from "@/lib/cv";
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

function Adapte({ profil, principal, offre }: { profil: Profil; principal: CvDocument; offre: Offre }) {
  const edition = useCv(profil, principal, offre);
  return (
    <Dialog.Root>
      <div className="mx-auto max-w-4xl space-y-4">
        <Redaction offre={offre} edition={edition} />
        <div className="flex flex-wrap items-center gap-2">
          <Origine edition={edition} principal={principal} offre={offre} />
          <Dialog.Trigger asChild>
            <Button genre="doux" taille="moyen">
              <Maximize2 /> Thème et rubriques
            </Button>
          </Dialog.Trigger>
          <Exporter cv={edition.cv} fichier={offre.entreprise} />
        </div>
        <Page edition={edition} />
        <Verifier vigilance={offre.vigilance} />
      </div>
      <Dialog.Portal>
        <Editeur edition={edition} entreprise={offre.entreprise} />
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function CvAdapte({ profil, offre }: { profil: Profil; offre: Offre }) {
  if (profil.principal) return <Adapte profil={profil} principal={profil.principal} offre={offre} />;
  return <p className="rounded-3xl bg-voile p-5 text-douce">Ton CV s'affichera ici dès qu'il sera prêt.</p>;
}
