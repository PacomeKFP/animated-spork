import { cn } from "cn";
import { type LucideIcon, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { createContext, type ReactNode, useContext, useState } from "react";
import Marque from "@/components/Marque";
import { Button } from "@/components/ui/button";
import Infobulle from "@/components/ui/infobulle";
import { usePreference } from "@/lib/preference";

const Replie = createContext(false);
const GRAND_ECRAN = 1536;

type PropsEntree = { nom: string; court?: string; Icone: LucideIcon; total?: number; attente?: number; actif: boolean; choisir: () => void };

const Pastille = ({ nombre }: { nombre: number }) => (
  <span className="min-w-4.5 rounded-full bg-argile px-1 text-center text-[0.6875rem] leading-4.5 font-medium text-white tabular-nums">{nombre}</span>
);

/** Menu replié : une icône et un mot dessous. */
function Vignette({ nom, court = nom, Icone, total, attente, actif, choisir }: PropsEntree) {
  return (
    <Infobulle nom={total === undefined ? nom : `${nom}, ${total}`} cote="right">
      <button
        type="button"
        aria-pressed={actif}
        aria-label={nom}
        onClick={choisir}
        className={cn(
          "relative flex w-full flex-none flex-col items-center gap-0.5 rounded-2xl px-1 py-1.5 transition-colors",
          actif ? "bg-papier shadow-douce" : "text-douce hover:bg-papier/60 hover:text-encre",
        )}
      >
        <Icone className={cn("size-4.5", actif && "text-argile")} aria-hidden />
        <span className="text-[0.6875rem] leading-tight">{court}</span>
        {!!attente && (
          <span className="absolute -top-1 -right-0.5">
            <Pastille nombre={attente} />
          </span>
        )}
      </button>
    </Infobulle>
  );
}

export function Entree(props: PropsEntree) {
  const { nom, Icone, total, attente, actif, choisir } = props;
  if (useContext(Replie)) return <Vignette {...props} />;
  return (
    <button
      type="button"
      aria-pressed={actif}
      onClick={choisir}
      className={cn(
        "flex min-h-10 w-full flex-none items-center gap-3 rounded-2xl px-3.5 text-left text-[0.9375rem] transition-colors",
        actif ? "bg-papier font-medium shadow-douce" : "text-douce hover:bg-papier/60 hover:text-encre",
      )}
    >
      <Icone className={cn("size-4.5 flex-none", actif && "text-argile")} aria-hidden />
      <span className="flex-1 leading-tight">{nom}</span>
      {total !== undefined && <span className="text-[0.8125rem] tabular-nums opacity-70">{total}</span>}
      {!!attente && <Pastille nombre={attente} />}
    </button>
  );
}

export function Groupe({ titre, detaille, children }: { titre: string; detaille?: boolean; children: ReactNode }) {
  const replie = useContext(Replie);
  if (replie && detaille) return null;
  return (
    <nav aria-label={titre} className="flex flex-col gap-1">
      {replie ? <hr className="mx-2 mb-1" /> : <h2 className="px-3.5 pb-1 text-[0.8125rem] text-douce">{titre}</h2>}
      {children}
    </nav>
  );
}

type Props = { sousTitre: string; children: ReactNode };

function Tiroir({ sousTitre, children }: Props) {
  const [ouvert, ouvrir] = useState(false);
  return (
    <Dialog.Root open={ouvert} onOpenChange={ouvrir}>
      <header className="flex flex-none items-center justify-between lg:hidden">
        <Marque sousTitre={sousTitre} />
        <Dialog.Trigger asChild>
          <Button genre="doux" taille="moyen">
            <Menu /> Menu
          </Button>
        </Dialog.Trigger>
      </header>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-in bg-encre/25 fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          onClick={() => ouvrir(false)}
          className="fixed inset-y-0 left-0 z-50 flex w-72 animate-in flex-col gap-6 overflow-y-auto rounded-r-[1.75rem] bg-fond p-4 shadow-haute outline-none slide-in-from-left"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title asChild>
              <div>
                <Marque sousTitre={sousTitre} />
              </div>
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button genre="nu" taille="rond" aria-label="Fermer le menu">
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function Lateral({ sousTitre, children }: Props) {
  const [replie, replier] = usePreference("menu-replie", innerWidth < GRAND_ECRAN);
  return (
    <>
      <Tiroir sousTitre={sousTitre}>{children}</Tiroir>
      <Replie value={replie}>
        <aside className={cn("hidden flex-none flex-col gap-5 transition-[width] duration-300 ease-out lg:flex", replie ? "w-18 items-center" : "w-58")}>
          <Marque sousTitre={sousTitre} reduite={replie} />
          <div className={cn("defile flex min-h-0 w-full flex-1 flex-col gap-5 overflow-y-auto pb-2", replie && "items-center")}>{children}</div>
          <Entree
            nom={replie ? "Déplier le menu" : "Replier le menu"}
            court="Déplier"
            Icone={replie ? PanelLeftOpen : PanelLeftClose}
            actif={false}
            choisir={() => replier(!replie)}
          />
        </aside>
      </Replie>
    </>
  );
}
