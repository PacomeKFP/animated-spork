import { FileUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Choix d'un CV, avec son nom une fois choisi. */
export default function Fichier({ fichier, choisir }: { fichier?: File; choisir: (fichier?: File) => void }) {
  if (fichier)
    return (
      <span className="inline-flex h-9 max-w-full items-center gap-1 rounded-full bg-lilas-pale pl-3.5 text-sm text-lilas-encre">
        <span className="truncate">{fichier.name}</span>
        <Button genre="nu" taille="rond" aria-label="Retirer ce fichier" onClick={() => choisir(undefined)}>
          <X />
        </Button>
      </span>
    );
  return (
    <Button asChild genre="doux" taille="moyen">
      <label className="cursor-pointer">
        <FileUp /> Joindre un CV
        <input type="file" accept=".pdf,.docx,.txt" className="sr-only" onChange={({ target }) => choisir(target.files?.[0])} />
      </label>
    </Button>
  );
}
