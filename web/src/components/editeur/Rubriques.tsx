import { cn } from "cn";
import { ChevronDown, Eye, EyeOff, Trash2 } from "lucide-react";
import AjoutRubrique from "@/components/editeur/AjoutRubrique";
import EnTeteReglages from "@/components/editeur/EnTeteReglages";
import Partage from "@/components/editeur/Partage";
import { Choix, Outil } from "@/components/ui/champs";
import { CADRE, FORMES, type Forme, type Section } from "@/lib/cv";
import { dansSection, type Edition, type Recette } from "@/lib/edition";
import { enOptions } from "@/lib/options";

type Props = { edition: Edition; ouverte: string; ouvrir: (id: string) => void };

const PLACES = { corps: "Partie principale", cote: "Colonne ou bas de page", libre: "Zone libre, à glisser sur la page" };
function Reglages({ edition, section }: { edition: Edition; section: Section }) {
  const changer = (morceau: Partial<Section>) => edition.modifier(dansSection(section.id, (cible) => Object.assign(cible, morceau)));
  const placer = (place: string) => changer({ place: place as Section["place"], cadre: section.cadre ?? CADRE });
  return (
    <div className="space-y-4 px-2 pt-1 pb-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Choix nom="Présentation" valeur={section.forme} options={enOptions(FORMES)} changer={(forme) => changer({ forme: forme as Forme })} />
        <Choix nom="Emplacement" valeur={section.place} options={enOptions(PLACES)} changer={placer} />
      </div>
      <Partage
        nom="Reprendre dans tous les CV"
        precision={`« ${section.titre} » remplacera cette rubrique dans les CV de toutes les offres, textes adaptés compris.`}
        partager={() => edition.partager?.({ sections: [section] })}
      />
    </div>
  );
}

const retirer = (id: string): Recette =>
  function effacer(cv) {
    cv.sections = cv.sections.filter((section) => section.id !== id);
  };

function Intitule({ section: { titre, visible }, actif, basculer }: { section: Section; actif: boolean; basculer: () => void }) {
  return (
    <button type="button" aria-expanded={actif} onClick={basculer} className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 text-left">
      <ChevronDown className={cn("size-4 flex-none text-douce transition-transform", !actif && "-rotate-90")} />
      <span className={cn("truncate font-medium", !visible && "text-douce line-through")}>{titre || "Sans titre"}</span>
    </button>
  );
}

function Ligne({ edition, section, ouverte, ouvrir }: Props & { section: Section }) {
  const { id, visible } = section;
  const actif = ouverte === id;
  const basculer = dansSection(id, (cible) => {
    cible.visible = !visible;
  });
  return (
    <li className={cn("rounded-3xl transition", actif ? "bg-voile px-2" : "hover:bg-voile/60")}>
      <div className="flex items-center gap-1 px-2">
        <Intitule section={section} actif={actif} basculer={() => ouvrir(actif ? "" : id)} />
        <Outil nom={visible ? "Masquer" : "Afficher"} onClick={() => edition.modifier(basculer)}>
          {visible ? <Eye /> : <EyeOff />}
        </Outil>
        <Outil nom="Supprimer" onClick={() => edition.modifier(retirer(id))}>
          <Trash2 />
        </Outil>
      </div>
      {actif && <Reglages edition={edition} section={section} />}
    </li>
  );
}

export default function Rubriques(props: Props) {
  return (
    <div className="space-y-6">
      <p className="text-sm text-douce">
        Clique dans la page pour écrire. Entrée ajoute une ligne, une sélection affiche le gras et la couleur, la poignée au survol déplace un bloc.
      </p>
      <EnTeteReglages edition={props.edition} />
      <ul className="space-y-1">
        {props.edition.cv.sections.map((section) => (
          <Ligne key={section.id} {...props} section={section} />
        ))}
      </ul>
      <AjoutRubrique {...props} />
    </div>
  );
}
