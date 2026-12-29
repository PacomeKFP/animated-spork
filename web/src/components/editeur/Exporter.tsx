import { ChevronDown, Download, Eye, FileText, LoaderCircle } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { useState } from "react";
import Apercu from "@/components/editeur/Apercu";
import Impression from "@/components/editeur/Impression";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/admin";
import { type CvDocument, nommerFichier } from "@/lib/cv";
import { telecharger } from "@/lib/telecharger";

type Tache = "apercu" | "pdf";
type Props = { cv: CvDocument; fichier: string };

const LIGNE = "flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-[0.9375rem] outline-none data-highlighted:bg-voile";

function Formats({ pdf, word, occupe }: { pdf: () => void; word: () => void; occupe: boolean }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button taille="moyen" disabled={occupe}>
          {occupe ? <LoaderCircle className="animate-spin" /> : <Download />} <span className="max-sm:sr-only">Télécharger</span> <ChevronDown />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={8} className="bulle z-50 min-w-56 animate-in fade-in-0 zoom-in-96">
          <DropdownMenu.Item className={LIGNE} onSelect={pdf}>
            <Download className="size-4 text-argile" /> PDF
          </DropdownMenu.Item>
          <DropdownMenu.Item className={LIGNE} onSelect={word}>
            <FileText className="size-4 text-lilas-encre" /> Word, modifiable
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function useExport({ cv, fichier }: Props) {
  const [tache, demander] = useState<Tache | null>(null);
  const [pdf, garder] = useState<Blob | null>(null);
  const { occupe, message, lancer } = useAction();
  const nom = nommerFichier(cv.entete.nom, fichier);
  const recevoir = (produit: Blob | null) => {
    if (produit && tache === "pdf") telecharger(produit, `${nom}.pdf`);
    garder(tache === "apercu" ? produit : null);
    if (tache === "pdf" || !produit) demander(null);
  };
  const fermer = () => {
    demander(null);
    garder(null);
  };
  const word = () =>
    lancer(async () => {
      const { creerWord } = await import("@/lib/word");
      telecharger(await creerWord(cv), `${nom}.docx`);
      return "";
    });
  return { tache, demander, pdf, recevoir, fermer, word, message, occupe: occupe || tache === "pdf", nom };
}

export default function Exporter({ cv, fichier }: Props) {
  const { tache, demander, pdf, recevoir, fermer, word, message, occupe, nom } = useExport({ cv, fichier });
  return (
    <div className="flex flex-none items-center gap-1.5">
      {message && <p className="text-sm text-argile-encre">{message}</p>}
      <Button genre="doux" taille="moyen" onClick={() => demander("apercu")}>
        <Eye /> <span className="max-sm:sr-only">Aperçu</span>
      </Button>
      <Formats pdf={() => demander("pdf")} word={word} occupe={occupe} />
      {tache && !pdf && <Impression cv={cv} finir={recevoir} />}
      {tache === "apercu" && <Apercu pdf={pdf} titre="Aperçu du CV" fermer={fermer} telecharger={() => pdf && telecharger(pdf, `${nom}.pdf`)} />}
    </div>
  );
}
