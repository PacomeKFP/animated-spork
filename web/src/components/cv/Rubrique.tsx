import { type CSSProperties, memo } from "react";
import Dessins from "@/components/cv/Dessins";
import Etape from "@/components/cv/Etape";
import Texte from "@/components/cv/Texte";
import type { Section } from "@/lib/cv";
import { dansSection } from "@/lib/edition";
import { enCss, points } from "@/lib/lettre";
import { useMise } from "@/lib/mise";
import { useRedige } from "@/lib/redaction";

const poserLibre = ({ x, y, l, fond, bord }: NonNullable<Section["cadre"]>): CSSProperties => ({
  left: `${x}%`,
  top: `${y}cqw`,
  width: `${l}%`,
  background: fond,
  border: bord && `${points(0.75)} solid ${bord}`,
  padding: fond || bord ? points(6) : undefined,
});

/** Largeurs des colonnes d'un CV importé, tant que leur nombre n'a pas changé. */
const regler = (colonnes: number, grille: number[] = []) =>
  ({ "--grille": grille.length === colonnes - 1 ? `${grille.map(points).join(" ")} minmax(0, 1fr)` : `repeat(${colonnes}, minmax(0, 1fr))` }) as CSSProperties;

function Titre({ section: { id, titre, place, reglages } }: { section: Section }) {
  const { lettre } = useMise(place === "cote");
  const renommer = (texte: string) =>
    dansSection(id, (cible) => {
      cible.titre = texte;
    });
  return (
    <h3 style={enCss(lettre("rubrique", reglages?.titre))}>
      <Texte champ={`${id}.titre`} sorte="rubrique" valeur={titre} invite="Titre de la rubrique" ecrire={renommer} />
      <i aria-hidden />
    </h3>
  );
}

function Rubrique({ section }: { section: Section }) {
  const { id, titre, forme, elements, place, cadre, largeur, colonnes, grille, reglages } = section;
  const redige = useRedige();
  const libre = place === "libre" && cadre ? poserLibre(cadre) : undefined;
  const style = { ...enCss(reglages?.bloc), ...libre, gridColumn: `span ${largeur ?? 6}` };
  return (
    <section data-rubrique={id} data-forme={forme} className={libre && "libre"} style={style}>
      <Dessins traces={reglages?.bloc?.traces} />
      {(redige || titre) && <Titre section={section} />}
      <div className="elements" data-colonnes={elements.length > 1 ? colonnes : undefined} style={colonnes ? regler(colonnes, grille) : undefined}>
        {elements.map((element) => (
          <Etape key={element.id} section={section} element={element} />
        ))}
      </div>
    </section>
  );
}

export default memo(Rubrique);
