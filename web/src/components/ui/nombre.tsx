import { cn } from "cn";
import { Minus, Plus } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useState } from "react";

type Reglage = { valeur: number; changer: (valeur: number) => void; pas?: number; min?: number; max?: number; valide?: () => void };

const lisible = (valeur: number) => String(Math.round(valeur * 100) / 100).replace(".", ",");

function useNombre({ valeur, changer, pas = 0.5, min = 0, max = 200, valide }: Reglage) {
  const [saisie, saisir] = useState<string | null>(null);
  const poser = (nouvelle: number) => {
    const bornee = Math.min(max, Math.max(min, Math.round(nouvelle * 100) / 100));
    saisir(null);
    if (Number.isFinite(bornee) && bornee !== valeur) changer(bornee);
  };
  const lire = () => saisie !== null && poser(Number.parseFloat(saisie.replace(",", ".")));
  const touches: Record<string, () => void> = { ArrowUp: () => poser(valeur + pas), ArrowDown: () => poser(valeur - pas) };
  touches.Enter = () => {
    lire();
    valide?.();
  };
  const frapper = (evenement: KeyboardEvent) => {
    if (!touches[evenement.key]) return;
    evenement.preventDefault();
    touches[evenement.key]();
  };
  return { texte: saisie ?? lisible(valeur), saisir, lire, frapper, avancer: (sens: number) => poser(valeur + sens * pas) };
}

const Pas = ({ nom, agir, children }: { nom: string; agir: () => void; children: ReactNode }) => (
  <button
    type="button"
    aria-label={nom}
    onMouseDown={(evenement) => evenement.preventDefault()}
    onClick={agir}
    className="grid size-7 flex-none place-items-center rounded-full hover:bg-voile [&_svg]:size-3.5"
  >
    {children}
  </button>
);

/** Nombre réglable au clavier ou par petits pas, comme une taille en points. */
export default function Nombre({ nom, className, ...reglage }: Reglage & { nom: string; className?: string }) {
  const { texte, saisir, lire, frapper, avancer } = useNombre(reglage);
  const actions = { onChange: ({ target }: { target: HTMLInputElement }) => saisir(target.value), onBlur: lire, onKeyDown: frapper };
  return (
    <span className={cn("inline-flex h-9 flex-none items-center rounded-full border bg-papier px-1", className)}>
      <Pas nom={`${nom} : diminuer`} agir={() => avancer(-1)}>
        <Minus />
      </Pas>
      <input
        aria-label={nom}
        title={nom}
        inputMode="decimal"
        value={texte}
        {...actions}
        onFocus={({ target }) => target.select()}
        className="w-9 bg-transparent text-center text-sm tabular-nums outline-none"
      />
      <Pas nom={`${nom} : augmenter`} agir={() => avancer(1)}>
        <Plus />
      </Pas>
    </span>
  );
}
