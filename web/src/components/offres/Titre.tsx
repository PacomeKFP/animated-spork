import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Briefcase,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Hourglass,
  MapPin,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Outil } from "@/components/ui/champs";
import Choix from "@/components/ui/choix";
import { Monogramme, Puce } from "@/components/ui/reperes";
import { cloture, type Offre, situer } from "@/lib/donnees";
import { enOptions } from "@/lib/options";
import { STATUTS, type Statut } from "@/lib/suivi";

export type Navigation = {
  offre: Offre;
  statut?: Statut;
  noter: (id: string, statut: Statut) => void;
  fermer: () => void;
  liste: boolean;
  montrer: (liste: boolean) => void;
  precedente?: () => void;
  suivante?: () => void;
};

function reperes(offre: Offre) {
  const liste = [
    { Icone: MapPin, texte: situer(offre) },
    { Icone: Briefcase, texte: offre.contrat },
    { Icone: CalendarDays, texte: offre.debut },
    { Icone: Banknote, texte: offre.salaire },
    { Icone: Hourglass, texte: cloture(offre) },
  ];
  return liste.filter(({ texte }) => texte && !/non renseign/i.test(texte));
}

function Trajet({ fermer, liste, montrer, precedente, suivante }: Navigation) {
  return (
    <div className="-ml-2 flex items-center gap-0.5">
      <Button genre="nu" taille="moyen" onClick={fermer} className="xl:hidden">
        <ArrowLeft /> Toutes les offres
      </Button>
      <Button genre="nu" taille="moyen" onClick={() => montrer(!liste)} className="max-xl:hidden">
        {liste ? <PanelLeftClose /> : <PanelLeftOpen />} {liste ? "Masquer la liste" : "Afficher la liste"}
      </Button>
      <span className="flex-1" />
      <Outil nom="Offre précédente" disabled={!precedente} onClick={precedente}>
        <ChevronLeft />
      </Outil>
      <Outil nom="Offre suivante" disabled={!suivante} onClick={suivante}>
        <ChevronRight />
      </Outil>
    </div>
  );
}

export function Actions({ offre, statut, noter, className }: Pick<Navigation, "offre" | "statut" | "noter"> & { className?: string }) {
  return (
    <div className={className}>
      <Choix
        compact
        nom="Suivi de la candidature"
        valeur={statut ?? "etudier"}
        options={enOptions(STATUTS)}
        changer={(choix) => noter(offre.id, choix as Statut)}
        className="max-md:flex-1"
      />
      <Button asChild taille="moyen">
        <a href={offre.url} target="_blank" rel="noreferrer">
          Postuler <ArrowUpRight />
        </a>
      </Button>
    </div>
  );
}

export default function Titre(props: Navigation) {
  const { offre } = props;
  return (
    <header className="flex-none bg-linear-to-b from-lilas-pale/70 to-transparent px-4 pt-3 pb-3 lg:px-6">
      <Trajet {...props} />
      <div className="mt-1.5 flex items-start gap-3.5">
        <Monogramme nom={offre.entreprise} className="shadow-douce" />
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 font-rond text-xl leading-tight font-bold text-balance">{offre.titre}</h2>
          <p className="truncate text-sm text-douce">
            {offre.entreprise}
            {offre.source && `, via ${offre.source}`}
          </p>
        </div>
        <Actions {...props} className="hidden items-center gap-2 md:flex" />
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {reperes(offre).map(({ Icone, texte }) => (
          <Puce key={texte}>
            <Icone aria-hidden /> {texte}
          </Puce>
        ))}
      </div>
    </header>
  );
}
