import { type ClipboardEvent, type FocusEvent, type KeyboardEvent, useContext, useLayoutEffect, useRef } from "react";
import Riche from "@/components/cv/Riche";
import type { CvDocument } from "@/lib/cv";
import { Redaction, type Repere, reprendre } from "@/lib/redaction";
import { propre, relire } from "@/lib/riche";

type Recette = (cv: CvDocument) => void;
export type Suite = { couper: (avant: string, apres: string[]) => Recette; fusionner: (texte: string) => Recette | null };
type Props = { valeur: string; invite: string; ecrire: (texte: string) => Recette; repere?: Repere; suite?: Suite };

function separer(zone: HTMLElement) {
  const curseur = getSelection()?.getRangeAt(0);
  if (!curseur) return null;
  curseur.deleteContents();
  const reste = document.createRange();
  reste.setStart(curseur.endContainer, curseur.endOffset);
  reste.setEnd(zone, zone.childNodes.length);
  const apres = reste.extractContents();
  return { avant: propre(relire(zone)), apres: propre(relire(apres)) };
}

const auDebut = (zone: HTMLElement) => {
  const curseur = getSelection()?.getRangeAt(0);
  if (!curseur?.collapsed) return false;
  const avant = document.createRange();
  avant.selectNodeContents(zone);
  avant.setEnd(curseur.startContainer, curseur.startOffset);
  return !avant.toString();
};

const quitter = (zone: HTMLElement) => {
  zone.blur();
  return true;
};

function preparer(suite: Suite | undefined, appliquer: (recette: Recette) => void) {
  const inserer = (zone: HTMLElement, lignes: string[]) => {
    const coupe = suite && separer(zone);
    if (coupe) appliquer(suite.couper([coupe.avant, lignes[0]].join(""), [...lignes.slice(1, -1), lignes[lignes.length - 1] + coupe.apres]));
    return !!suite;
  };
  const fusionner = (zone: HTMLElement) => {
    const recette = suite && auDebut(zone) ? suite.fusionner(propre(relire(zone))) : null;
    if (recette) appliquer(recette);
    return !!recette;
  };
  return { inserer, fusionner };
}

function useFrappe({ suite }: Props, appliquer: (recette: Recette) => void) {
  const { inserer, fusionner } = preparer(suite, appliquer);
  const passer = (zone: HTMLElement) => inserer(zone, ["", ""]) || quitter(zone);
  const touches: Record<string, (zone: HTMLElement) => boolean> = { Escape: quitter, Backspace: fusionner, Enter: passer };
  const frapper = (evenement: KeyboardEvent<HTMLElement>) => {
    if (touches[evenement.key]?.(evenement.currentTarget)) evenement.preventDefault();
  };
  const coller = (evenement: ClipboardEvent<HTMLElement>) => {
    evenement.preventDefault();
    const lignes = evenement.clipboardData.getData("text/plain").split(/\r?\n/).map(propre).filter(Boolean);
    if (lignes.length < 2 || !inserer(evenement.currentTarget, lignes)) document.execCommand("insertText", false, lignes.join(" "));
  };
  return { frapper, coller };
}

type PropsZone = Props & { appliquer: (recette: Recette) => void };

function useZone(props: PropsZone) {
  const { ecrire, repere, appliquer } = props;
  const zone = useRef<HTMLSpanElement>(null);
  const initial = useRef("");
  const { frapper, coller } = useFrappe(props, appliquer);
  useLayoutEffect(() => {
    if (zone.current && repere) reprendre(zone.current, repere);
  });
  const onFocus = ({ currentTarget }: FocusEvent<HTMLElement>) => {
    initial.current = propre(relire(currentTarget));
  };
  const onBlur = ({ currentTarget }: FocusEvent<HTMLElement>) => {
    const texte = propre(relire(currentTarget));
    if (texte !== initial.current) appliquer(ecrire(texte));
  };
  return { ref: zone, onFocus, onBlur, onKeyDown: frapper, onPaste: coller };
}

function Zone(props: PropsZone) {
  const { valeur, invite } = props;
  const actions = useZone(props);
  return (
    // biome-ignore lint/a11y/useSemanticElements: la zone garde la mise en page du CV
    <span
      key={valeur}
      {...actions}
      contentEditable
      suppressContentEditableWarning
      spellCheck
      role="textbox"
      tabIndex={0}
      aria-label={invite}
      data-invite={invite}
    >
      <Riche texte={valeur} />
    </span>
  );
}

export default function Texte(props: Props) {
  const modifier = useContext(Redaction);
  return modifier ? <Zone {...props} appliquer={modifier} /> : <Riche texte={props.valeur} />;
}
