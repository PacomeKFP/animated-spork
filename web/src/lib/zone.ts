import { type ClipboardEvent, type KeyboardEvent, useContext, useLayoutEffect, useRef } from "react";
import type { Recette } from "@/lib/edition";
import { Redaction, reprendre } from "@/lib/redaction";
import { propre } from "@/lib/riche";

type Touches = Record<string, (zone: HTMLElement, evenement: KeyboardEvent<HTMLElement>) => boolean>;
export type Zone = { champ: string; lire: (zone: HTMLElement) => string; ecrire: (texte: string) => Recette; touches?: Touches; paragraphes?: boolean };

const validations = new WeakMap<HTMLElement, () => void>();
/** Enregistre le contenu affiché d'une zone sans attendre qu'on la quitte. */
export const valider = (zone: HTMLElement) => validations.get(zone)?.();

const quitter = (zone: HTMLElement) => {
  zone.blur();
  return true;
};

function coller(evenement: ClipboardEvent<HTMLElement>, paragraphes?: boolean) {
  evenement.preventDefault();
  const lignes = evenement.clipboardData.getData("text/plain").split(/\r?\n/).map(propre).filter(Boolean);
  for (const [rang, ligne] of (paragraphes ? lignes : [lignes.join(" ")]).entries()) {
    if (rang) document.execCommand("insertParagraph");
    document.execCommand("insertText", false, ligne);
  }
}

export function useZone({ champ, lire, ecrire, touches = {}, paragraphes }: Zone) {
  const modifier = useContext(Redaction);
  const ref = useRef<HTMLElement>(null);
  const initial = useRef("");
  const enregistrer = () => {
    const texte = ref.current ? lire(ref.current) : initial.current;
    if (texte === initial.current) return;
    initial.current = texte;
    modifier?.(ecrire(texte));
  };
  useLayoutEffect(() => {
    if (!ref.current) return;
    validations.set(ref.current, enregistrer);
    if (document.activeElement !== ref.current) initial.current = lire(ref.current);
    reprendre(ref.current, champ);
  });
  const onKeyDown = (evenement: KeyboardEvent<HTMLElement>) => {
    if (evenement.key === "Enter" && evenement.shiftKey) return;
    const actions: Touches = { Escape: quitter, ...touches };
    if (actions[evenement.key]?.(evenement.currentTarget, evenement)) evenement.preventDefault();
  };
  return { ref, onBlur: enregistrer, onKeyDown, onPaste: (evenement: ClipboardEvent<HTMLElement>) => coller(evenement, paragraphes) };
}
