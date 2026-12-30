import { FileUp } from "lucide-react";
import { useRef } from "react";
import { Outil } from "@/components/ui/champs";

/** Remplace le CV principal d'une personne par son PDF, repris à l'identique. */
export default function Reproduire({ occupe, choisir }: { occupe: boolean; choisir: (fichier: File) => void }) {
  const champ = useRef<HTMLInputElement>(null);
  return (
    <>
      <Outil nom="Reprendre son CV à l'identique (PDF)" disabled={occupe} onClick={() => champ.current?.click()}>
        <FileUp />
      </Outil>
      <input
        ref={champ}
        type="file"
        accept=".pdf"
        aria-label="CV en PDF à reproduire"
        className="hidden"
        onChange={({ target }) => {
          const [fichier] = target.files ?? [];
          if (fichier) choisir(fichier);
          target.value = "";
        }}
      />
    </>
  );
}
