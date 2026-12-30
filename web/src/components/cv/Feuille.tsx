import { memo, type ReactNode, type Ref, useImperativeHandle, useMemo } from "react";
import Dessins from "@/components/cv/Dessins";
import EnTete from "@/components/cv/EnTete";
import Ornement from "@/components/cv/Ornement";
import Rubrique from "@/components/cv/Rubrique";
import { useAjustement } from "@/lib/ajustement";
import type { CvDocument, Section } from "@/lib/cv";
import { type Groupe, grouper } from "@/lib/groupes";
import { Mise } from "@/lib/mise";
import { attributs, type Style, situerCoupe, variables } from "@/lib/styles";
import { completer } from "@/lib/themes";

type Portee = { dans: string; children?: ReactNode; sections: Section[] };

function Zone({ dans, sections, children }: Portee) {
  const Balise = dans === "cote" ? "aside" : "div";
  const grille = dans !== "cote" && sections.some(({ largeur }) => largeur && largeur < 6);
  return (
    <Balise className={dans} data-zone={dans} data-grille={grille || undefined}>
      {children}
      {sections.map((section) => (
        <Rubrique key={section.id} section={section} />
      ))}
    </Balise>
  );
}

function Colonnes({ groupe, seul, entete, style }: { groupe: Groupe; seul: boolean; entete: ReactNode; style: Style }) {
  const { bande, corps, cote } = groupe;
  if (bande) return <Zone dans="bande" sections={[bande]} />;
  const plein = !cote.length && !seul && style.entete !== "cote";
  return (
    <div className="groupe" data-plein={plein || undefined}>
      <Zone dans="corps" sections={corps}>
        {style.entete === "corps" && entete}
      </Zone>
      {!plein && (
        <Zone dans="cote" sections={cote}>
          {style.entete === "cote" && entete}
        </Zone>
      )}
    </div>
  );
}

type Props = { cv: CvDocument; figee?: boolean; ref?: Ref<HTMLElement | null> };

function Contenu({ cv: { entete, sections, style } }: { cv: CvDocument }) {
  const groupes = useMemo(() => grouper(sections), [sections]);
  const porteur = groupes.find(({ bande }) => !bande);
  const interne = ["cote", "corps"].includes(style.entete) && !["simple", "marge"].includes(style.disposition);
  const tete = <EnTete entete={entete} />;
  return (
    <Mise value={style}>
      <Ornement style={style} />
      <Dessins traces={style.gabarit?.traces} />
      {!interne && tete}
      {groupes.map((groupe) => (
        <Colonnes key={groupe.cle} groupe={groupe} seul={groupes.length === 1} entete={interne && groupe === porteur && tete} style={style} />
      ))}
      {sections
        .filter(({ visible, place }) => visible && place === "libre")
        .map((section) => (
          <Rubrique key={section.id} section={section} />
        ))}
    </Mise>
  );
}

function Feuille({ cv: document, figee, ref }: Props) {
  const style = useMemo(() => completer(document.style), [document.style]);
  const cv = { ...document, style };
  const { feuille, pages } = useAjustement(cv, figee);
  useImperativeHandle(ref, () => feuille.current as HTMLElement);
  return (
    <div className="cadre" data-pages={pages} style={situerCoupe(style)}>
      <article ref={feuille} className="feuille" {...attributs(style)} style={variables(style)} lang="fr" aria-label="CV">
        <Contenu cv={cv} />
      </article>
    </div>
  );
}

export default memo(Feuille);
