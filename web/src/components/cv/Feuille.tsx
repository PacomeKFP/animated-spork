import { memo, type Ref, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import EnTete from "@/components/cv/EnTete";
import Ornement from "@/components/cv/Ornement";
import Rubrique from "@/components/cv/Rubrique";
import type { CvDocument, Place } from "@/lib/cv";
import { attributs, variables } from "@/lib/styles";
import { completer } from "@/lib/themes";

const FORMAT = 297 / 210;
const TAILLE_MINIMALE = 0.78;
const PRECISION = 0.015;
const TITRES = [1, 0.92, 0.84, 0.76];

const compter = (feuille: HTMLElement) => Math.ceil(feuille.offsetHeight / (feuille.offsetWidth * FORMAT) - 0.002);

const surUneLigne = (titre: HTMLElement) => titre.offsetHeight < 1.7 * Number.parseFloat(getComputedStyle(titre).fontSize);

function resserrer(feuille: HTMLElement) {
  const titre = feuille.querySelector("h1");
  for (const essai of titre ? TITRES : []) {
    feuille.style.setProperty("--titre", String(essai));
    if (surUneLigne(titre as HTMLElement)) return;
  }
}

function ajuster(feuille: HTMLElement, { taille, unePage }: CvDocument["style"]) {
  const essayer = (essai: number) => {
    feuille.style.setProperty("--taille", String(essai));
    return compter(feuille);
  };
  const pages = essayer(taille);
  if (!unePage || pages === 1) return pages;
  if (essayer(TAILLE_MINIMALE) > 1) return essayer(taille);
  let [bas, haut] = [TAILLE_MINIMALE, taille];
  while (haut - bas > PRECISION) {
    const milieu = (bas + haut) / 2;
    if (essayer(milieu) === 1) bas = milieu;
    else haut = milieu;
  }
  return essayer(bas);
}

function useAjustement({ style, sections, entete }: CvDocument, figee?: boolean) {
  const feuille = useRef<HTMLElement>(null);
  const [pages, setPages] = useState(1);
  // biome-ignore lint/correctness/useExhaustiveDependencies: le contenu change la hauteur mesurée
  useLayoutEffect(() => {
    const page = feuille.current;
    if (figee || !page) return;
    let largeur = 0;
    const mesurer = () => {
      largeur = page.offsetWidth;
      if (!largeur) return;
      resserrer(page);
      setPages(ajuster(page, style));
    };
    const observateur = new ResizeObserver(() => !largeur && mesurer());
    observateur.observe(page);
    document.fonts.addEventListener("loadingdone", mesurer);
    mesurer();
    return () => {
      observateur.disconnect();
      document.fonts.removeEventListener("loadingdone", mesurer);
    };
  }, [style, sections, entete, figee]);
  return { feuille, pages };
}

type Props = { cv: CvDocument; figee?: boolean; ref?: Ref<HTMLElement | null> };

function Feuille({ cv: document, figee, ref }: Props) {
  const style = useMemo(() => completer(document.style), [document.style]);
  const cv = { ...document, style };
  const { feuille, pages } = useAjustement(cv, figee);
  useImperativeHandle(ref, () => feuille.current as HTMLElement);
  const rubriques = (place: Place) =>
    cv.sections.filter((section) => section.visible && section.place === place).map((section) => <Rubrique key={section.id} section={section} />);
  return (
    <div className="cadre" data-pages={pages}>
      <article
        ref={feuille}
        className="feuille"
        {...attributs(cv.style)}
        data-capitales={cv.style.capitales}
        style={variables(cv.style)}
        lang="fr"
        aria-label="CV"
      >
        <Ornement style={cv.style} />
        <EnTete entete={cv.entete} />
        <div className="corps">{rubriques("corps")}</div>
        <aside>{rubriques("cote")}</aside>
        {rubriques("libre")}
      </article>
    </div>
  );
}

export default memo(Feuille);
