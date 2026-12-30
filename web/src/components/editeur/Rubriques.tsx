import { cn } from "cn";
import { ChevronDown, Eye, EyeOff, Trash2 } from "lucide-react";
import AjoutRubrique from "@/components/editeur/AjoutRubrique";
import EnTeteReglages from "@/components/editeur/EnTeteReglages";
import Partage from "@/components/editeur/Partage";
import Couleur from "@/components/themes/Couleur";
import { Button } from "@/components/ui/button";
import { Choix, Outil } from "@/components/ui/champs";
import { CADRE, type Cadre, FORMES, type Forme, type Section } from "@/lib/cv";
import { dansSection, type Edition, type Recette } from "@/lib/edition";
import { elargir, LARGEURS } from "@/lib/groupes";
import { enOptions } from "@/lib/options";
import { brut } from "@/lib/riche";

type Props = { edition: Edition; ouverte: string; ouvrir: (id: string) => void };

const PLACES = {
  corps: "Partie principale",
  cote: "Colonne ou bas de page",
  large: "Bande sur toute la page",
  libre: "Zone libre, à glisser sur la page",
};
const COLONNES = { "0": "Une seule ligne", "1": "Une colonne", "2": "Deux colonnes", "3": "Trois colonnes" };

function Encadrement({ cadre, changer }: { cadre: Cadre; changer: (cadre: Cadre) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Couleur clair nom="Fond" valeur={cadre.fond ?? "#ffffff"} changer={(fond) => changer({ ...cadre, fond })} />
      <Couleur nom="Bordure" valeur={cadre.bord ?? "#ffffff"} changer={(bord) => changer({ ...cadre, bord })} />
      {(cadre.fond || cadre.bord) && (
        <Button genre="nu" taille="moyen" onClick={() => changer({ ...cadre, fond: undefined, bord: undefined })}>
          Sans cadre
        </Button>
      )}
    </div>
  );
}

type PropsDisposition = { edition: Edition; section: Section; changer: (morceau: Partial<Section>) => void };

function Disposition({ edition, section: { id, forme, place, cadre, largeur = 6, colonnes = 1 }, changer }: PropsDisposition) {
  const placer = (lieu: string) =>
    lieu === "large" ? edition.modifier(({ sections }) => elargir(sections, id)) : changer({ place: lieu as Section["place"], cadre: cadre ?? CADRE });
  return (
    <>
      <Choix nom="Présentation" valeur={forme} options={enOptions(FORMES)} changer={(choix) => changer({ forme: choix as Forme })} />
      <Choix nom="Emplacement" valeur={place} options={enOptions(PLACES)} changer={placer} />
      {place === "corps" && (
        <Choix nom="Largeur" valeur={String(largeur)} options={enOptions(LARGEURS)} changer={(choix) => changer({ largeur: Number(choix) })} />
      )}
      <Choix nom="Contenu sur" valeur={String(colonnes)} options={enOptions(COLONNES)} changer={(choix) => changer({ colonnes: Number(choix) })} />
    </>
  );
}

function Reglages({ edition, section }: { edition: Edition; section: Section }) {
  const changer = (morceau: Partial<Section>) => edition.modifier(dansSection(section.id, (cible) => Object.assign(cible, morceau)));
  return (
    <div className="space-y-4 px-2 pt-1 pb-5">
      <Disposition edition={edition} section={section} changer={changer} />
      {section.place === "libre" && <Encadrement cadre={section.cadre ?? CADRE} changer={(cadre) => changer({ cadre })} />}
      {edition.partager && (
        <Partage
          nom="Reprendre dans tous les CV"
          precision={`« ${brut(section.titre)} » remplacera cette rubrique dans ton CV principal et dans les CV déjà retouchés.`}
          partager={() => edition.partager?.({ sections: [section] })}
        />
      )}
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
        Clique dans la page pour écrire et mettre en forme avec la barre du haut. Au survol, la poignée déplace un bloc, même à côté d'un autre.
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
