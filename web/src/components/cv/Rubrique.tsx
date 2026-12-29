import { memo, useContext } from "react";
import Texte, { type Suite } from "@/components/cv/Texte";
import { type Element, FORMES, type Section } from "@/lib/cv";
import { dansElement, dansSection } from "@/lib/edition";
import { Redaction, viser } from "@/lib/redaction";

type Props = { section: Section; element: Element };
const INVITES = { titre: "Intitulé", lieu: "Entreprise ou école, ville", dates: "Dates" };

function Champ({ section, element, nom }: Props & { nom: keyof typeof INVITES }) {
  const ecrire = (texte: string) =>
    dansElement(section.id, element.id, (cible) => {
      cible[nom] = texte;
    });
  return <Texte valeur={element[nom]} invite={INVITES[nom]} ecrire={ecrire} />;
}

function enchainer({ section, element }: Props, rang: number): Suite {
  const agir = (recette: (lignes: string[]) => void) => dansElement(section.id, element.id, ({ lignes }) => recette(lignes));
  const couper = (avant: string, apres: string[]) =>
    agir((lignes) => {
      lignes.splice(rang, 1, avant, ...apres);
      viser({ bloc: element.id, rang: rang + apres.length });
    });
  const fusionner = (texte: string) =>
    rang > 0 || (!texte && element.lignes.length > 1)
      ? agir((lignes) => {
          lignes.splice(rang, 1);
          if (rang > 0) lignes[rang - 1] = `${lignes[rang - 1]} ${texte}`.trim();
          viser({ bloc: element.id, rang: Math.max(rang - 1, 0), fin: true });
        })
      : null;
  return { couper, fusionner };
}

function Lignes(props: Props) {
  const { section, element } = props;
  const redige = useContext(Redaction);
  const { puces } = FORMES[section.forme];
  const Balise = puces ? "li" : "p";
  const visibles = redige ? (element.lignes.length ? element.lignes : [""]) : element.lignes.filter(Boolean);
  const reecrire = (rang: number) => (texte: string) => dansElement(section.id, element.id, ({ lignes }) => lignes.splice(rang, 1, texte));
  const lignes = visibles.map((ligne, rang) => (
    <Balise key={`${rang}-${ligne}`} className={puces ? undefined : "ligne"}>
      <Texte valeur={ligne} invite="Écrire ici" ecrire={reecrire(rang)} repere={{ bloc: element.id, rang }} suite={enchainer(props, rang)} />
    </Balise>
  ));
  return puces && lignes.length ? <ul>{lignes}</ul> : lignes;
}

function Etape(props: Props) {
  const redige = useContext(Redaction);
  const { id, titre, dates, lieu } = props.element;
  const forme = FORMES[props.section.forme];
  return (
    <div className="etape" data-bloc={id}>
      {forme.titre && (redige || titre || dates) && (
        <h4>
          <span>
            <Champ {...props} nom="titre" />
          </span>
          {forme.dates && (redige || dates) && (
            <time>
              <Champ {...props} nom="dates" />
            </time>
          )}
        </h4>
      )}
      {forme.dates && (redige || lieu) && (
        <p className="lieu">
          <Champ {...props} nom="lieu" />
        </p>
      )}
      <Lignes {...props} />
    </div>
  );
}

function Rubrique({ section }: { section: Section }) {
  const { id, titre, forme, elements, place, cadre } = section;
  const redige = useContext(Redaction);
  const renommer = (texte: string) =>
    dansSection(id, (cible) => {
      cible.titre = texte;
    });
  const libre = place === "libre" && cadre ? { left: `${cadre.x}%`, top: `${cadre.y}cqw`, width: `${cadre.l}%` } : undefined;
  return (
    <section data-rubrique={id} data-forme={forme} className={libre && "libre"} style={libre}>
      {(redige || titre) && (
        <h3>
          <Texte valeur={titre} invite="Titre de la rubrique" ecrire={renommer} />
          <i aria-hidden />
        </h3>
      )}
      <div className="elements">
        {elements.map((element) => (
          <Etape key={element.id} section={section} element={element} />
        ))}
      </div>
    </section>
  );
}

export default memo(Rubrique);
