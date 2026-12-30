import { Bot, Globe, Palette, Users } from "lucide-react";
import { Tooltip } from "radix-ui";
import { type FormEvent, type ReactNode, useState } from "react";
import Formulaires from "@/components/admin/Formulaires";
import Ia from "@/components/admin/Ia";
import Personnes from "@/components/admin/Personnes";
import Plateformes from "@/components/admin/Plateformes";
import Themes from "@/components/admin/Themes";
import Dunes from "@/components/Dunes";
import Lateral, { Entree, Groupe } from "@/components/Lateral";
import Marque from "@/components/Marque";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import Page from "@/components/ui/page";
import { type Tableau, useTableau } from "@/lib/admin";

const PAGES = {
  personnes: { nom: "Personnes", Icone: Users },
  plateformes: { nom: "Plateformes", Icone: Globe },
  themes: { nom: "Thèmes de CV", court: "Thèmes", Icone: Palette },
  ia: { nom: "Modèle d'IA", court: "Modèle", Icone: Bot },
};
type Volet = keyof typeof PAGES;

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

function Navigation({ page, choisir }: { page: Volet; choisir: (page: Volet) => void }) {
  return (
    <Lateral sousTitre="Administration">
      <Groupe titre="Administration">
        {Object.entries(PAGES).map(([cle, entree]) => (
          <Entree key={cle} {...entree} actif={cle === page} choisir={() => choisir(cle as Volet)} />
        ))}
      </Groupe>
    </Lateral>
  );
}

const VUES: Record<Volet, (props: { tableau: Tableau; recharger: () => Promise<void> }) => ReactNode> = {
  personnes: ({ tableau, recharger }) => <Personnes personnes={tableau.personnes} rythme={tableau.rythme} recharger={recharger} />,
  plateformes: ({ tableau, recharger }) => (
    <>
      <Plateformes plateformes={tableau.plateformes} recharger={recharger} />
      <Formulaires comptes={tableau.formulaires} />
    </>
  ),
  themes: ({ tableau, recharger }) => <Themes themes={tableau.themes} recharger={recharger} />,
  ia: ({ tableau, recharger }) => <Ia initiale={tableau.ia} recharger={recharger} />,
};

export default function Admin() {
  const { tableau, erreur, recharger } = useTableau();
  const [page, choisir] = useState<Volet>("personnes");
  if (!tableau) return erreur ? <Connexion erreur={location.hash.length > 1 ? erreur : ""} /> : null;
  const Vue = VUES[page];
  return (
    <Tooltip.Provider delayDuration={250}>
      <div className="flex h-full flex-col gap-3 p-3 lg:flex-row lg:gap-4">
        <Navigation page={page} choisir={choisir} />
        {page === "themes" ? (
          <Vue tableau={tableau} recharger={recharger} />
        ) : (
          <Page key={page}>
            <div className="mx-auto max-w-5xl space-y-5">
              <Vue tableau={tableau} recharger={recharger} />
            </div>
          </Page>
        )}
      </div>
    </Tooltip.Provider>
  );
}
