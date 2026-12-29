import { cn } from "cn";
import { type ReactNode, useState } from "react";
import Apparence from "@/components/editeur/Apparence";
import Bandeau, { type PropsBandeau } from "@/components/editeur/Bandeau";
import Page from "@/components/editeur/Page";
import Rubriques from "@/components/editeur/Rubriques";
import Onglets from "@/components/ui/onglets";
import { type Collection, useMesThemes } from "@/lib/collection";
import { usePreference } from "@/lib/preference";

type Vue = { nom: string; contenu: ReactNode };
type Props = PropsBandeau & { collection?: Collection; extra?: Vue; depart?: string };

function Panneau({ vues, depart }: { vues: Record<string, Vue>; depart: string }) {
  const [vue, choisir] = useState(depart);
  const noms = Object.fromEntries(Object.entries(vues).map(([cle, { nom }]) => [cle, nom]));
  return (
    <div className="carte flex h-full w-full flex-col overflow-hidden lg:w-84 2xl:w-96">
      <Onglets nom="Réglages" valeur={vue} options={noms} choisir={choisir} className="mx-4 mt-4 flex-none" />
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{vues[vue].contenu}</div>
    </div>
  );
}

function Volet({ ouvert, children }: { ouvert: boolean; children: ReactNode }) {
  return (
    <aside
      inert={!ouvert}
      aria-label="Réglages du CV"
      className={cn(
        "flex-none overflow-hidden transition-[width,opacity,margin] duration-300 ease-out",
        ouvert ? "mr-3 w-full max-lg:mr-0 lg:w-84 2xl:w-96" : "w-0 opacity-0",
      )}
    >
      {children}
    </aside>
  );
}

export default function Atelier({ collection, extra, depart = "apparence", ...bandeau }: Props) {
  const { edition } = bandeau;
  const miens = useMesThemes(edition.themes);
  const [panneau, deplier] = usePreference("reglages", innerWidth >= 1024);
  const [ouverte, ouvrir] = useState("");
  const vues: Record<string, Vue> = {
    ...(extra && { extra }),
    apparence: { nom: "Thème", contenu: <Apparence edition={edition} collection={collection ?? miens} /> },
    contenu: { nom: "Rubriques", contenu: <Rubriques edition={edition} ouverte={ouverte} ouvrir={ouvrir} /> },
  };
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-3">
      <Bandeau {...bandeau} panneau={panneau} deplier={() => deplier(!panneau)} />
      <div className="flex min-h-0 flex-1">
        <Volet ouvert={panneau}>
          <Panneau vues={vues} depart={depart} />
        </Volet>
        <section
          data-defile
          aria-label="Page du CV, modifiable"
          className={cn("min-w-0 flex-1 overflow-auto rounded-3xl pt-5 pb-8", panneau && "max-lg:hidden")}
        >
          <Page edition={edition} suivre={ouvrir} className="max-w-4xl" />
        </section>
      </div>
    </div>
  );
}
