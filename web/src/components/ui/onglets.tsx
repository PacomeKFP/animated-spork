import { cn } from "cn";
import { useLayoutEffect, useRef, useState } from "react";

type Props = { nom: string; valeur: string; options: Record<string, string>; choisir: (cle: string) => void; className?: string };

/** Place de l'onglet actif, suivie quand la barre change de largeur. */
function usePlace(valeur: string) {
  const barre = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState({ left: 0, width: 0 });
  useLayoutEffect(() => {
    const placer = () => {
      const actif = barre.current?.querySelector<HTMLElement>(`[data-cle="${valeur}"]`);
      if (actif) setPlace({ left: actif.offsetLeft, width: actif.offsetWidth });
    };
    placer();
    const observateur = new ResizeObserver(placer);
    if (barre.current) observateur.observe(barre.current);
    return () => observateur.disconnect();
  }, [valeur]);
  return { barre, place };
}

export default function Onglets({ nom, valeur, options, choisir, className }: Props) {
  const { barre, place } = usePlace(valeur);
  return (
    <div ref={barre} role="tablist" aria-label={nom} className={cn("defile relative flex gap-1 overflow-x-auto rounded-full bg-voile p-1", className)}>
      <span className="absolute inset-y-1 rounded-full bg-papier shadow-douce transition-all duration-300 ease-out" style={place} />
      {Object.entries(options).map(([cle, intitule]) => (
        <button
          key={cle}
          type="button"
          role="tab"
          data-cle={cle}
          aria-selected={cle === valeur}
          onClick={() => choisir(cle)}
          className={cn(
            "relative h-9 flex-1 rounded-full px-2.5 text-[0.9375rem] whitespace-nowrap transition-colors",
            cle === valeur ? "font-medium" : "text-douce hover:text-encre",
          )}
        >
          {intitule}
        </button>
      ))}
    </div>
  );
}
