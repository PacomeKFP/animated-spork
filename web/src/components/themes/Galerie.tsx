import { cn } from "cn";
import { Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import Miniature from "@/components/cv/Miniature";
import { Outil } from "@/components/ui/champs";
import type { CvDocument } from "@/lib/cv";
import type { Style, Theme } from "@/lib/styles";
import { THEMES } from "@/lib/themes";

type PropsVignette = { cv: CvDocument; theme: Theme; actif: boolean; choisir: (style: Style) => void; retirer?: () => void };

function Vignette({ cv, theme: { nom, style }, actif, choisir, retirer }: PropsVignette) {
  const apercu = useMemo(() => ({ ...cv, style }), [cv, style]);
  return (
    <div className="group relative">
      <button type="button" aria-pressed={actif} onClick={() => choisir(style)} className="block w-full text-left">
        <Miniature
          cv={apercu}
          className={cn("transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-haute", actif && "shadow-douce ring-3 ring-argile")}
        />
        <span className={cn("mt-2 block px-1 text-sm", actif && "font-medium")}>{nom}</span>
      </button>
      {retirer && (
        <Outil nom={`Supprimer ${nom}`} onClick={retirer} className="absolute top-2 right-2 bg-papier shadow-douce">
          <Trash2 />
        </Outil>
      )}
    </div>
  );
}

function Genres({ genres, genre, filtrer }: { genres: string[]; genre: string; filtrer: (genre: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {genres.map((nom) => (
        <button
          key={nom}
          type="button"
          aria-pressed={nom === genre}
          onClick={() => filtrer(nom)}
          className={cn("h-8 rounded-full px-3 text-sm transition", nom === genre ? "bg-lilas-pale font-medium text-lilas-encre" : "text-douce hover:bg-voile")}
        >
          {nom}
        </button>
      ))}
    </div>
  );
}

type Props = { cv: CvDocument; persos: Theme[]; choisir: (style: Style) => void; retirer: (cle: string) => void };

export default function Galerie({ cv, persos, choisir, retirer }: Props) {
  const [genre, filtrer] = useState("Tous");
  const [modele] = useState(cv);
  const tous = [...persos, ...THEMES];
  const effacer = ({ cle, genre: rayon }: Theme) => (rayon === "Mes thèmes" ? () => retirer(cle) : undefined);
  return (
    <section className="space-y-4">
      <Genres genres={["Tous", ...new Set(tous.map((theme) => theme.genre))]} genre={genre} filtrer={filtrer} />
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-5">
        {tous
          .filter((theme) => genre === "Tous" || theme.genre === genre)
          .map((theme) => (
            <Vignette key={theme.cle} cv={modele} theme={theme} actif={cv.style.modele === theme.cle} choisir={choisir} retirer={effacer(theme)} />
          ))}
      </div>
    </section>
  );
}
