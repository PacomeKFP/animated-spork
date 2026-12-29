import { cn } from "cn";
import { Bot, Globe, Palette, Users } from "lucide-react";
import { Tooltip } from "radix-ui";
import { type FormEvent, type ReactNode, useState } from "react";
import Ia from "@/components/admin/Ia";
import Personnes from "@/components/admin/Personnes";
import Plateformes from "@/components/admin/Plateformes";
import Themes from "@/components/admin/Themes";
import Dunes from "@/components/Dunes";
import Marque from "@/components/Marque";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import { type Tableau, useTableau } from "@/lib/admin";

const PAGES = {
  personnes: { nom: "Personnes", Icone: Users },
  plateformes: { nom: "Plateformes", Icone: Globe },
  themes: { nom: "Thèmes de CV", Icone: Palette },
  ia: { nom: "Modèle d'IA", Icone: Bot },
};
type Page = keyof typeof PAGES;

function Connexion({ erreur }: { erreur: string }) {
  const [cle, setCle] = useState("");
  const entrer = (evenement: FormEvent) => {
    evenement.preventDefault();
    location.hash = cle.trim();
  };
  return (
    <main className="relative grid h-full place-content-center overflow-hidden px-6">
      <Dunes />
      <form onSubmit={entrer} className="carte relative w-[min(26rem,calc(100vw-3rem))] space-y-5 p-7">
        <Marque sousTitre="Administration" />
        <Champ nom="Clé d'accès" type="password" valeur={cle} changer={setCle} aide={erreur || "Elle se trouve à la fin de ton lien d'administration."} />
        <Button type="submit" className="w-full">
          Entrer
        </Button>
      </form>
    </main>
  );
}

function Navigation({ page, choisir }: { page: Page; choisir: (page: Page) => void }) {
  return (
    <header className="flex flex-none flex-col gap-4 lg:gap-7">
      <Marque sousTitre="Administration" />
      <nav aria-label="Administration" className="defile flex gap-1.5 overflow-x-auto lg:flex-col">
        {Object.entries(PAGES).map(([cle, { nom, Icone }]) => (
          <button
            key={cle}
            type="button"
            aria-pressed={cle === page}
            onClick={() => choisir(cle as Page)}
            className={cn(
              "flex h-11 flex-none items-center gap-3 rounded-full px-4 text-[0.9375rem] transition [&_svg]:size-4.5",
              cle === page ? "bg-papier font-medium shadow-douce" : "text-douce hover:bg-papier/60 hover:text-encre",
            )}
          >
            <Icone aria-hidden /> {nom}
          </button>
        ))}
      </nav>
    </header>
  );
}

const VUES: Record<Page, (props: { tableau: Tableau; recharger: () => Promise<void> }) => ReactNode> = {
  personnes: ({ tableau, recharger }) => <Personnes personnes={tableau.personnes} recharger={recharger} />,
  plateformes: ({ tableau, recharger }) => <Plateformes plateformes={tableau.plateformes} recharger={recharger} />,
  themes: ({ tableau, recharger }) => <Themes themes={tableau.themes} recharger={recharger} />,
  ia: ({ tableau, recharger }) => <Ia initiale={tableau.ia} recharger={recharger} />,
};

export default function Admin() {
  const { tableau, erreur, recharger } = useTableau();
  const [page, choisir] = useState<Page>("personnes");
  if (!tableau) return erreur ? <Connexion erreur={location.hash.length > 1 ? erreur : ""} /> : null;
  const Vue = VUES[page];
  return (
    <Tooltip.Provider delayDuration={250}>
      <div className="flex h-full flex-col gap-4 p-3 lg:grid lg:grid-cols-[14.5rem_1fr] lg:gap-6 lg:p-4">
        <Navigation page={page} choisir={choisir} />
        <main key={page} className="min-h-0 flex-1 animate-in overflow-y-auto pb-6 duration-300 fade-in-0">
          <div className="mx-auto max-w-5xl space-y-5">
            <Vue tableau={tableau} recharger={recharger} />
          </div>
        </main>
      </div>
    </Tooltip.Provider>
  );
}
