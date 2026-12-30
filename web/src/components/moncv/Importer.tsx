import { FileUp, LoaderCircle } from "lucide-react";
import { useAction } from "@/lib/admin";
import { garder } from "@/lib/classeur";
import { reprendreCv } from "@/lib/importation";

/** Reproduit un CV en PDF et l'ouvre dans l'éditeur. */
export default function Importer({ ouvrir }: { ouvrir: (cle: string) => void }) {
  const { occupe, message, lancer } = useAction();
  const importer = (fichier?: File) =>
    fichier &&
    lancer(async () => {
      const cv = await reprendreCv(fichier);
      if (!cv) return "Ce fichier n'a pas pu être reproduit. Choisis un PDF dont le texte se sélectionne.";
      ouvrir(garder(cv, fichier.name.replace(/\.pdf$/i, "")));
      return "";
    });
  return (
    <label className="flex aspect-[210/240] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-lilas bg-lilas-pale/50 p-4 text-center transition hover:bg-lilas-pale">
      <span className="grid size-12 place-items-center rounded-full bg-papier text-lilas-encre shadow-douce">
        {occupe ? <LoaderCircle className="size-5 animate-spin" /> : <FileUp className="size-5" />}
      </span>
      <span className="font-medium">{occupe ? "Reproduction du CV" : "Importer un CV"}</span>
      <span className="text-[0.8125rem] text-douce text-pretty">{message || "Un PDF, repris à l'identique et modifiable"}</span>
      <input type="file" accept=".pdf" className="sr-only" onChange={({ target }) => importer(target.files?.[0])} />
    </label>
  );
}
