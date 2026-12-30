import { type Ref, useContext } from "react";
import Riche from "@/components/cv/Riche";
import type { Recette } from "@/lib/edition";
import type { Role } from "@/lib/lettre";
import { Redaction } from "@/lib/redaction";
import { relire } from "@/lib/riche";
import { lireSelection } from "@/lib/selection";
import { useZone } from "@/lib/zone";

/** Ce que font Entrée et Effacer dans une suite de textes, comme les coordonnées. */
export type Suite = { couper: (avant: string, apres: string) => Recette; fusionner: () => Recette };
type Props = { champ: string; sorte: Role; valeur: string; invite: string; ecrire: (texte: string) => Recette; suite?: Suite };

function separer(zone: HTMLElement) {
  const curseur = getSelection()?.getRangeAt(0);
  if (!curseur) return null;
  curseur.deleteContents();
  const reste = document.createRange();
  reste.setStart(curseur.endContainer, curseur.endOffset);
  reste.setEnd(zone, zone.childNodes.length);
  const apres = relire(reste.extractContents());
  return [relire(zone), apres] as const;
}

/** Entrée coupe le texte en deux coordonnées, Effacer retire celle qui est vide. */
function useTouches(suite: Suite | undefined) {
  const modifier = useContext(Redaction);
  const passer = (zone: HTMLElement) => {
    const coupe = suite && separer(zone);
    if (coupe) modifier?.(suite.couper(...coupe));
    else zone.blur();
    return true;
  };
  const effacer = (zone: HTMLElement) => {
    const debut = suite && lireSelection()?.fin === 0 && !zone.textContent;
    if (debut) modifier?.(suite.fusionner());
    return !!debut;
  };
  return { Enter: passer, Backspace: effacer };
}

const EDITABLE = { contentEditable: true, suppressContentEditableWarning: true, spellCheck: true, role: "textbox", tabIndex: 0 } as const;

function Zone({ champ, sorte, valeur, invite, ecrire, suite }: Props) {
  const { ref, ...actions } = useZone({ champ, lire: relire, ecrire, touches: useTouches(suite) });
  const reperes = { "data-champ": champ, "data-role": sorte, "data-invite": invite, "aria-label": invite, "data-vide": !valeur || undefined };
  return (
    <span key={valeur} ref={ref as Ref<HTMLSpanElement>} {...EDITABLE} {...actions} {...reperes}>
      <Riche texte={valeur} />
    </span>
  );
}

export default function Texte(props: Props) {
  return useContext(Redaction) ? <Zone {...props} /> : <Riche texte={props.valeur} />;
}
