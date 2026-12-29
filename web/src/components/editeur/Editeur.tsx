import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import Atelier from "@/components/editeur/Atelier";
import { Button } from "@/components/ui/button";
import type { Edition } from "@/lib/edition";

const FOND =
  "radial-gradient(60rem 40rem at 100% 0, var(--brume), transparent 70%), radial-gradient(50rem 40rem at 0 100%, var(--aube), transparent 70%), var(--fond)";

export default function Editeur({ edition, entreprise }: { edition: Edition; entreprise: string }) {
  return (
    <Dialog.Content
      aria-describedby={undefined}
      onOpenAutoFocus={(evenement) => evenement.preventDefault()}
      onEscapeKeyDown={(evenement) => evenement.preventDefault()}
      className="fixed inset-0 z-40 flex animate-in flex-col p-3 outline-none fade-in-0"
      style={{ background: FOND }}
    >
      <Dialog.Title className="sr-only">CV pour {entreprise}</Dialog.Title>
      <Atelier
        edition={edition}
        titre={`CV pour ${entreprise}`}
        fichier={entreprise}
        avant={
          <Dialog.Close asChild>
            <Button genre="nu" taille="rond" aria-label="Fermer l'éditeur">
              <X />
            </Button>
          </Dialog.Close>
        }
      />
    </Dialog.Content>
  );
}
