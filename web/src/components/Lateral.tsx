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

type PropsEntree = { nom: string; Icone: LucideIcon; total?: number; actif: boolean; choisir: () => void };

export function Entree({ nom, Icone, total, actif, choisir }: PropsEntree) {
  const replie = useContext(Replie);
  const bouton = (
    <button
      type="button"
      aria-pressed={actif}
      aria-label={replie ? nom : undefined}
      onClick={choisir}
      className={cn(
        "flex min-h-10 w-full flex-none items-center gap-3 rounded-2xl px-3.5 text-left text-[0.9375rem] transition-colors",
        replie && "size-11 justify-center px-0",
        actif ? "bg-papier font-medium shadow-douce" : "text-douce hover:bg-papier/60 hover:text-encre",
      )}
    >
      <Icone className={cn("size-4.5 flex-none", actif && "text-argile")} aria-hidden />
      {!replie && <span className="flex-1 leading-tight">{nom}</span>}
      {!replie && total !== undefined && <span className="text-[0.8125rem] tabular-nums opacity-70">{total}</span>}
    </button>
  );
  return replie ? (
    <Infobulle nom={total === undefined ? nom : `${nom}, ${total}`} cote="right">
      {bouton}
    </Infobulle>
  ) : (
    bouton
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
        <aside className={cn("hidden flex-none flex-col gap-5 transition-[width] duration-300 ease-out lg:flex", replie ? "w-14 items-center" : "w-58")}>
          <Marque sousTitre={sousTitre} reduite={replie} />
          <div className={cn("defile flex min-h-0 w-full flex-1 flex-col gap-5 overflow-y-auto pb-2", replie && "items-center")}>{children}</div>
          <Entree
            nom={replie ? "Déplier le menu" : "Replier le menu"}
            Icone={replie ? PanelLeftOpen : PanelLeftClose}
            actif={false}
            choisir={() => replier(!replie)}
          />
        </aside>
      </Replie>
    </>
  );
}
