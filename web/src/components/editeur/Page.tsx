import { type PointerEvent, type RefObject, type SyntheticEvent, useRef, useState } from "react";
import Feuille from "@/components/cv/Feuille";
import MiseEnForme from "@/components/editeur/MiseEnForme";
import Poignee from "@/components/editeur/Poignee";
import { type Cible, chercherDepot, type Depot, deposer, glisser } from "@/lib/deplacement";
import type { Edition } from "@/lib/edition";
import { Redaction } from "@/lib/redaction";

type Survol = Cible & { gauche: number; haut: number };

function reperer(element: EventTarget, cadre: DOMRect): Survol | null {
  if (!(element instanceof Element)) return null;
  const rubrique = element.closest<HTMLElement>("section[data-rubrique]");
  if (!rubrique) return null;
  const bloc = element.closest<HTMLElement>("[data-bloc]");
  const { right, top } = (bloc ?? rubrique).getBoundingClientRect();
  return { rubrique: rubrique.dataset.rubrique as string, bloc: bloc?.dataset.bloc, gauche: right - cadre.left, haut: top - cadre.top };
}

function useDeplacement({ cv, modifier }: Edition, feuille: RefObject<HTMLElement | null>) {
  const [depot, setDepot] = useState<Depot | null>(null);
  const saisir = (cible: Cible) => (depart: PointerEvent) => {
    const page = feuille.current;
    if (!page) return;
    depart.preventDefault();
    const libre = cv.sections.find(({ id }) => id === cible.rubrique)?.place === "libre" && !cible.bloc;
    let vise: Depot | null = null;
    const bouger = ({ clientX, clientY }: globalThis.PointerEvent) => {
      vise = libre ? null : chercherDepot(page, cible, clientX, clientY);
      setDepot(vise);
    };
    const lacher = ({ clientX, clientY }: globalThis.PointerEvent) => {
      removeEventListener("pointermove", bouger);
      setDepot(null);
      const part = 100 / page.offsetWidth;
      const recette = libre ? glisser(cible.rubrique, (clientX - depart.clientX) * part, (clientY - depart.clientY) * part) : vise && deposer(cible, vise);
      if (recette) modifier(recette);
    };
    addEventListener("pointermove", bouger);
    addEventListener("pointerup", lacher, { once: true });
  };
  return { depot, saisir };
}

export default function Page({ edition, suivre }: { edition: Edition; suivre: (rubrique: string) => void }) {
  const cadre = useRef<HTMLDivElement>(null);
  const feuille = useRef<HTMLElement>(null);
  const [survol, setSurvol] = useState<Survol | null>(null);
  const { depot, saisir } = useDeplacement(edition, feuille);
  const viser = ({ target }: SyntheticEvent) => {
    const trouve = cadre.current && reperer(target, cadre.current.getBoundingClientRect());
    if (trouve) setSurvol(trouve);
  };
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: suivi du survol pour placer les outils
    <div ref={cadre} className="relative mx-auto w-full max-w-4xl min-w-176" onMouseMove={viser} onMouseLeave={() => setSurvol(null)} onFocus={viser}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: ouvre les réglages de la rubrique touchée */}
      <div onFocus={({ target }) => suivre(target.closest<HTMLElement>("[data-rubrique]")?.dataset.rubrique ?? "")}>
        <Redaction value={edition.modifier}>
          <Feuille ref={feuille} cv={edition.cv} />
        </Redaction>
      </div>
      {survol && (
        <div className="absolute z-20 -translate-x-full -translate-y-[85%]" style={{ left: survol.gauche, top: survol.haut }}>
          <Poignee cible={survol} cv={edition.cv} modifier={edition.modifier} saisir={saisir(survol)} />
        </div>
      )}
      {depot && <div className="fixed z-30 h-1 rounded-full bg-argile" style={{ left: depot.x, top: depot.y - 2, width: depot.l }} />}
      <MiseEnForme />
    </div>
  );
}
