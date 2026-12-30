import { cn } from "cn";
import { Popover } from "radix-ui";
import { useState } from "react";

const NUANCIER = [
  ["#1f2933", "#3b4a5a", "#6b7280", "#22304a", "#1f3a68", "#2f74c0"],
  ["#17525c", "#0b5d63", "#2b8a78", "#1d5c3f", "#4f6549", "#87a06f"],
  ["#4b2e63", "#5f5287", "#a596c4", "#7a2436", "#8d4a5c", "#b8566a"],
  ["#8a3b22", "#c1512f", "#d08a6f", "#b7791f", "#e0a33e", "#a97a3d"],
];
const CLAIRS = ["#ffffff", "#fffdf8", "#fdfaf4", "#fffaf8", "#f8fafb", "#f7f8f4"];
const VALIDE = /^#[0-9a-f]{6}$/i;

type Props = { nom: string; valeur: string; clair?: boolean; changer: (couleur: string) => void; siennes?: string[] };

function Pastille({ couleur, actif, choisir }: { couleur: string; actif: boolean; choisir: (couleur: string) => void }) {
  return (
    <button
      type="button"
      aria-label={couleur}
      onClick={() => choisir(couleur)}
      className={cn("size-8 rounded-full ring-1 ring-black/10 transition hover:scale-110", actif && "outline-2 outline-offset-2 outline-argile")}
      style={{ background: couleur }}
    />
  );
}

export function Nuancier({ valeur, clair, changer, siennes = [] }: Omit<Props, "nom">) {
  const [saisie, saisir] = useState("");
  const ecrire = (texte: string) => {
    saisir(texte);
    if (VALIDE.test(texte)) changer(texte.toLowerCase());
  };
  return (
    <>
      <div className="grid grid-cols-6 gap-2">
        {[...new Set([...siennes, ...(clair ? CLAIRS : NUANCIER.flat())])].map((couleur) => (
          <Pastille key={couleur} couleur={couleur} actif={couleur === valeur} choisir={changer} />
        ))}
      </div>
      <input
        aria-label="Code de la couleur"
        value={saisie || valeur}
        onChange={({ target }) => ecrire(target.value)}
        className="h-10 w-full rounded-xl border bg-voile px-3 text-sm tabular-nums outline-none focus:border-lilas"
      />
    </>
  );
}

export default function Couleur({ nom, ...reste }: Props) {
  return (
    <Popover.Root>
      <Popover.Trigger className="flex h-11 min-w-0 flex-1 items-center gap-2.5 rounded-2xl border bg-papier px-3 text-sm transition hover:border-lilas data-[state=open]:border-lilas">
        <span className="size-6 flex-none rounded-full ring-1 ring-black/10" style={{ background: reste.valeur }} /> <span className="truncate">{nom}</span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          collisionPadding={12}
          className="bulle w-64 space-y-3 p-4! data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-96"
        >
          <Nuancier {...reste} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
