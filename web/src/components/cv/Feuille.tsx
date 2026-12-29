import { type Ref, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import EnTete from "@/components/cv/EnTete";
import Rubrique from "@/components/cv/Rubrique";
import type { CvDocument, Place } from "@/lib/cv";
import { attributs, variables } from "@/lib/styles";
import { completer } from "@/lib/themes";

const FORMAT = 297 / 210;
const TAILLE_MINIMALE = 0.78;

const compter = (feuille: HTMLElement) => Math.ceil(feuille.offsetHeight / (feuille.offsetWidth * FORMAT) - 0.002);

function ajuster(feuille: HTMLElement, { taille, unePage }: CvDocument["style"]) {
  const essayer = (essai: number) => {
    feuille.style.setProperty("--taille", String(essai));
    return compter(feuille);
  };
  if (unePage) for (let essai = taille; essai >= TAILLE_MINIMALE; essai -= 0.02) if (essayer(essai) === 1) return 1;
  return essayer(taille);
}

function useAjustement(cv: CvDocument) {
  const feuille = useRef<HTMLElement>(null);
  const [pages, setPages] = useState(1);
  useLayoutEffect(() => {
    const mesurer = () => feuille.current?.offsetWidth && setPages(ajuster(feuille.current, cv.style));
    const observateur = new ResizeObserver(mesurer);
    if (feuille.current?.parentElement) observateur.observe(feuille.current.parentElement);
    document.fonts.addEventListener("loadingdone", mesurer);
    mesurer();
    return () => {
      observateur.disconnect();
      document.fonts.removeEventListener("loadingdone", mesurer);
    };
  }, [cv]);
  return { feuille, pages };
}

export default function Feuille({ cv: document, ref }: { cv: CvDocument; ref?: Ref<HTMLElement | null> }) {
  const cv = useMemo(() => ({ ...document, style: completer(document.style) }), [document]);
  const { feuille, pages } = useAjustement(cv);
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
        <i className="ornement" aria-hidden />
        <EnTete entete={cv.entete} />
        <div className="corps">{rubriques("corps")}</div>
        <aside>{rubriques("cote")}</aside>
        {rubriques("libre")}
      </article>
    </div>
  );
}
