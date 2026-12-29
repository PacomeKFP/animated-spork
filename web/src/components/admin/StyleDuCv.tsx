import { Palette } from "lucide-react";
import { useRef } from "react";
import { Outil } from "@/components/ui/champs";

export default function StyleDuCv({ occupe, choisir }: { occupe: boolean; choisir: (fichier: File) => void }) {
  const champ = useRef<HTMLInputElement>(null);
  const lire = (fichier?: File) => fichier && choisir(fichier);
  return (
    <>
      <Outil nom="Reprendre le style de son CV (PDF)" disabled={occupe} onClick={() => champ.current?.click()}>
        <Palette />
      </Outil>
      <input
        ref={champ}
        type="file"
        accept=".pdf"
        aria-label="CV en PDF dont reprendre le style"
        className="hidden"
        onChange={({ target }) => {
          lire(target.files?.[0]);
          target.value = "";
        }}
      />
    </>
  );
}
