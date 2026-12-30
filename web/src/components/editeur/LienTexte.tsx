import { Link2 } from "lucide-react";
import { Popover } from "radix-ui";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";

const completer = (saisie: string) => {
  const adresse = saisie.trim();
  if (!adresse || /^(https?:|mailto:|tel:)/.test(adresse)) return adresse;
  return adresse.includes("@") ? `mailto:${adresse}` : `https://${adresse}`;
};

/** Pose un lien cliquable sur les mots choisis, conservé dans le PDF et dans Word. */
export default function LienTexte({ lier }: { lier: (adresse: string) => void }) {
  const [ouvert, ouvrir] = useState(false);
  const [adresse, saisir] = useState("");
  const poser = (evenement: FormEvent) => {
    evenement.preventDefault();
    lier(completer(adresse));
    ouvrir(false);
  };
  return (
    <Popover.Root open={ouvert} onOpenChange={ouvrir}>
      <Popover.Trigger
        aria-label="Lien"
        title="Lien sur les mots choisis"
        onMouseDown={(evenement) => evenement.preventDefault()}
        className="grid size-8 flex-none place-items-center rounded-full transition hover:bg-voile data-[state=open]:bg-lilas-pale [&_svg]:size-4"
      >
        <Link2 />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} collisionPadding={12} className="bulle w-80 p-4! data-[state=open]:animate-in data-[state=open]:fade-in-0">
          <form onSubmit={poser} className="space-y-3">
            <Champ
              nom="Adresse du lien"
              invite="github.com/mon-projet"
              valeur={adresse}
              changer={saisir}
              aide="Choisis d'abord des mots dans le CV. Une adresse vide retire le lien."
            />
            <Button type="submit" taille="moyen">
              Poser le lien
            </Button>
          </form>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
