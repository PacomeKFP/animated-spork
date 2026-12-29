import { ChevronDown, ChevronUp, Copy, EyeOff, GripVertical, Plus, Trash2 } from "lucide-react";
import type { PointerEvent, ReactNode } from "react";
import { type CvDocument, creerElement, type Element, type Section } from "@/lib/cv";
import type { Cible } from "@/lib/deplacement";
import { deplacer, type Modifier } from "@/lib/edition";
import { viser } from "@/lib/redaction";

type Props = { cible: Cible; cv: CvDocument; modifier: Modifier; saisir: (evenement: PointerEvent) => void };
type Action = { nom: string; Icone: typeof Plus; agir: (cv: CvDocument) => void };

const chercher = ({ sections }: CvDocument, { rubrique, bloc }: Cible) => {
  const rang = sections.findIndex(({ id }) => id === rubrique);
  const section = sections[rang];
  return { section, rang, position: section?.elements.findIndex(({ id }) => id === bloc) ?? -1 };
};

const neuf = () => crypto.randomUUID().slice(0, 8);
const copierBloc = (element: Element) => creerElement({ ...structuredClone(element), id: neuf() });

function ajouter(section: Section, position: number) {
  const element = creerElement({ lignes: [""] });
  section.elements.splice(position + 1, 0, element);
  viser({ bloc: element.id, rang: 0 });
}

function voisin(sections: Section[], rang: number, pas: number) {
  for (let autre = rang + pas; sections[autre]; autre += pas) if (sections[autre].place === sections[rang].place) return autre - rang;
  return 0;
}

const surBloc = (cible: Cible): Action[] => {
  const agir = (recette: (section: Section, position: number) => void) => (cv: CvDocument) => {
    const { section, position } = chercher(cv, cible);
    recette(section, position);
  };
  return [
    { nom: "Monter", Icone: ChevronUp, agir: agir(({ elements }, position) => deplacer(elements, position, -1)) },
    { nom: "Descendre", Icone: ChevronDown, agir: agir(({ elements }, position) => deplacer(elements, position, 1)) },
    { nom: "Ajouter un bloc dessous", Icone: Plus, agir: agir(ajouter) },
    { nom: "Dupliquer", Icone: Copy, agir: agir(({ elements }, position) => elements.splice(position + 1, 0, copierBloc(elements[position]))) },
    { nom: "Supprimer", Icone: Trash2, agir: agir(({ elements }, position) => elements.splice(position, 1)) },
  ];
};

const surRubrique = (cible: Cible): Action[] => {
  const agir = (recette: (sections: Section[], rang: number) => void) => (cv: CvDocument) => recette(cv.sections, chercher(cv, cible).rang);
  const masquer = (sections: Section[], rang: number) => {
    sections[rang].visible = false;
  };
  return [
    { nom: "Monter la rubrique", Icone: ChevronUp, agir: agir((sections, rang) => deplacer(sections, rang, voisin(sections, rang, -1))) },
    { nom: "Descendre la rubrique", Icone: ChevronDown, agir: agir((sections, rang) => deplacer(sections, rang, voisin(sections, rang, 1))) },
    { nom: "Ajouter un bloc", Icone: Plus, agir: agir((sections, rang) => ajouter(sections[rang], sections[rang].elements.length)) },
    { nom: "Masquer la rubrique", Icone: EyeOff, agir: agir(masquer) },
    { nom: "Supprimer la rubrique", Icone: Trash2, agir: agir((sections, rang) => sections.splice(rang, 1)) },
  ];
};

const Bouton = ({ nom, children, ...reste }: { nom: string; children: ReactNode; onClick?: () => void; onPointerDown?: (evenement: PointerEvent) => void }) => (
  <button type="button" aria-label={nom} title={nom} className="grid size-8 place-items-center rounded-full hover:bg-voile [&_svg]:size-4" {...reste}>
    {children}
  </button>
);

export default function Poignee({ cible, cv, modifier, saisir }: Props) {
  if (!chercher(cv, cible).section) return null;
  return (
    <div className="bulle flex rounded-full! p-1!" role="toolbar" aria-label={cible.bloc ? "Bloc" : "Rubrique"}>
      <Bouton nom="Glisser pour déplacer" onPointerDown={saisir}>
        <GripVertical className="cursor-grab" />
      </Bouton>
      {(cible.bloc ? surBloc(cible) : surRubrique(cible)).map(({ nom, Icone, agir }) => (
        <Bouton key={nom} nom={nom} onClick={() => modifier(agir)}>
          <Icone />
        </Bouton>
      ))}
    </div>
  );
}
