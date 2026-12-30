import { MoveVertical } from "lucide-react";
import { Popover } from "radix-ui";
import type { ReactNode } from "react";
import Nombre from "@/components/ui/nombre";
import type { Lettre } from "@/lib/lettre";

type Mesure = "avant" | "apres" | "entre" | "retrait" | "dx" | "dy";
const MESURES_BLOC: { cle: Mesure; nom: string; min?: number }[] = [
  { cle: "avant", nom: "Espace au-dessus", min: -40 },
  { cle: "apres", nom: "Espace en dessous", min: -40 },
  { cle: "entre", nom: "Espace entre les lignes de la liste", min: -10 },
  { cle: "retrait", nom: "Retrait à gauche" },
  { cle: "dx", nom: "Décalage vers la droite", min: -300 },
  { cle: "dy", nom: "Décalage vers le bas", min: -300 },
];

type Props = { lettre: Lettre; interligne?: number; regler: (morceau: Lettre) => void };

/** Espacements et position au demi-point près. */
export default function Paragraphe({ lettre, interligne, regler }: Props) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Espacement et position"
        title="Espacement et position"
        onMouseDown={(evenement) => evenement.preventDefault()}
        className="grid size-8 flex-none place-items-center rounded-full transition hover:bg-voile data-[state=open]:bg-lilas-pale [&_svg]:size-4"
      >
        <MoveVertical />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          collisionPadding={12}
          className="bulle w-84 space-y-2 p-4! text-sm data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          {interligne !== undefined && (
            <Reglage nom="Interligne">
              <Nombre nom="Interligne" pas={0.05} min={0.7} max={3} valeur={interligne} changer={(valeur) => regler({ interligne: valeur })} />
            </Reglage>
          )}
          {MESURES_BLOC.filter(({ cle }) => interligne !== undefined || (cle !== "entre" && cle !== "retrait")).map(({ cle, nom, min = 0 }) => (
            <Reglage key={cle} nom={nom}>
              <Nombre nom={nom} min={min} max={400} valeur={lettre[cle] ?? 0} changer={(valeur) => regler({ [cle]: valeur })} />
            </Reglage>
          ))}
          <p className="pt-1 text-[0.8125rem] text-douce">En points. Les flèches du clavier avancent d'un demi-point.</p>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

const Reglage = ({ nom, children }: { nom: string; children: ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <span>{nom}</span>
    {children}
  </div>
);
