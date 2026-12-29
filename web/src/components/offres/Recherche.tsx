import { cn } from "cn";
import { Search, SlidersHorizontal } from "lucide-react";
import { Popover } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Bascule, Choix } from "@/components/ui/champs";
import Selecteur from "@/components/ui/choix";
import { CONTRATS, type Recherche as Criteres, LIEUX, OPTIONS, TRIS, type Tri } from "@/lib/filtres";
import { enOptions } from "@/lib/options";

type Props = { total: number; metiers: Record<string, string>; recherche: Criteres; modifier: (morceau: Partial<Criteres>) => void };
const TRI = enOptions(Object.fromEntries(Object.entries(TRIS).map(([cle, nom]) => [cle, `Tri : ${nom.toLowerCase()}`])));

function Reglages({ metiers, recherche: { contrat, lieu, options, famille }, modifier }: Omit<Props, "total">) {
  const basculer = (cle: string) => modifier({ options: options.includes(cle) ? options.filter((autre) => autre !== cle) : [...options, cle] });
  return (
    <>
      <Choix
        nom="Métier"
        valeur={famille || "tous"}
        options={enOptions({ tous: "Tous les métiers", ...metiers })}
        changer={(choix) => modifier({ famille: choix === "tous" ? "" : choix })}
      />
      <Choix nom="Contrat" valeur={contrat} options={enOptions(CONTRATS)} changer={(choix) => modifier({ contrat: choix })} />
      <Choix nom="Lieu" valeur={lieu} options={enOptions(LIEUX)} changer={(choix) => modifier({ lieu: choix })} />
      <div>
        {Object.entries(OPTIONS).map(([cle, { nom }]) => (
          <Bascule key={cle} nom={nom} actif={options.includes(cle)} changer={() => basculer(cle)} />
        ))}
      </div>
      <Button genre="nu" taille="moyen" className="w-full" onClick={() => modifier({ contrat: "tous", lieu: "tous", options: [], famille: "" })}>
        Tout effacer
      </Button>
    </>
  );
}

function Filtres(props: Omit<Props, "total">) {
  const { contrat, lieu, options, famille } = props.recherche;
  const nombre = options.length + [contrat, lieu, famille || "tous"].filter((choix) => choix !== "tous").length;
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <Button genre={nombre ? "pale" : "doux"} taille="moyen">
          <SlidersHorizontal /> Filtres{nombre > 0 && ` (${nombre})`}
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={8} collisionPadding={12} className="bulle w-80 animate-in space-y-4 p-5! fade-in-0 zoom-in-96">
          <Reglages {...props} />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export default function Recherche({ total, metiers, recherche, modifier }: Props) {
  return (
    <section aria-label="Recherche" className="flex flex-wrap items-center gap-2">
      <label className="relative block w-full">
        <Search className="absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-douce" />
        <span className="sr-only">Rechercher une offre</span>
        <input
          value={recherche.texte}
          onChange={({ target }) => modifier({ texte: target.value })}
          placeholder={`Chercher parmi ${total} offres`}
          className={cn("carte h-11 w-full rounded-full pr-4 pl-11 outline-none placeholder:text-douce focus:ring-4 focus:ring-lilas/25")}
        />
      </label>
      <Filtres metiers={metiers} recherche={recherche} modifier={modifier} />
      <Selecteur compact nom="Tri" valeur={recherche.tri} options={TRI} changer={(tri) => modifier({ tri: tri as Tri })} />
    </section>
  );
}
