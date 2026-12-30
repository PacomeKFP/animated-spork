import { Baseline } from "lucide-react";
import { Popover } from "radix-ui";
import { Nuancier } from "@/components/themes/Couleur";

const NOIRS = ["#000000", "#1d2628", "#5f6368", "#ffffff"];

export default function Encre({ valeur, changer }: { valeur: string; changer: (couleur: string) => void }) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Couleur du texte"
        title="Couleur du texte"
        onMouseDown={(evenement) => evenement.preventDefault()}
        className="relative grid size-8 flex-none place-items-center rounded-full transition hover:bg-voile data-[state=open]:bg-lilas-pale [&_svg]:size-4"
      >
        <Baseline />
        <span className="absolute inset-x-2 bottom-1 h-1 rounded-full ring-1 ring-black/10" style={{ background: valeur }} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} collisionPadding={12} className="bulle w-64 space-y-3 p-4! data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <Nuancier valeur={valeur} changer={changer} siennes={NOIRS} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
