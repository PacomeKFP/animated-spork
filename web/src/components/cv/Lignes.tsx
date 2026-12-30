import { type FormEvent, type Ref, useContext } from "react";
import Riche from "@/components/cv/Riche";
import { NUE } from "@/lib/cv";
import type { Recette } from "@/lib/edition";
import { enBloc, enLigne, type Lettre } from "@/lib/lettre";
import { Redaction } from "@/lib/redaction";
import { propre, relire } from "@/lib/riche";
import { choisir, FIN } from "@/lib/selection";
import { useZone } from "@/lib/zone";

type Props = {
  champ: string;
  lignes: string[];
  signe?: string;
  colonnes?: number;
  lettre: Lettre;
  nue: Lettre;
  ecrire: (lignes: string[]) => Recette;
};

const estNue = (noeud: Node) => noeud instanceof HTMLElement && noeud.dataset.nue !== undefined;
const lireLigne = (noeud: Node) => {
  const texte = noeud instanceof Text ? propre(noeud.data) : relire(noeud);
  return texte && (estNue(noeud) ? NUE : "") + texte;
};
const lire = (zone: HTMLElement) => [...zone.childNodes].map(lireLigne).filter(Boolean).join("\n");

const ligneActive = () => {
  const noeud = getSelection()?.anchorNode;
  return (noeud instanceof Element ? noeud : noeud?.parentElement)?.closest("li, p");
};
const refuserVide = () => !ligneActive()?.textContent;

/** Remet un paragraphe quand tout le texte a été effacé, pour garder la mise en forme. */
function reconstruire({ currentTarget: zone }: FormEvent<HTMLElement>) {
  if (zone.querySelector("li, p")) return;
  const ligne = document.createElement(zone.tagName === "UL" ? "li" : "p");
  if (ligne.tagName === "P") ligne.className = "ligne";
  ligne.textContent = zone.textContent;
  zone.replaceChildren(ligne);
  choisir(zone, { debut: FIN, fin: FIN });
}

function Contenu({ lignes, signe, lettre, nue }: Pick<Props, "lignes" | "signe" | "lettre" | "nue">) {
  const Balise = signe ? "li" : "p";
  return lignes.map((ligne, rang) => {
    const libre = ligne.startsWith(NUE);
    return (
      <Balise key={rang} className={signe ? undefined : "ligne"} data-nue={(signe && libre) || undefined} style={enLigne(libre ? nue : lettre)}>
        <Riche texte={libre ? ligne.slice(1) : ligne} />
      </Balise>
    );
  });
}

const attributs = ({ signe, colonnes, lettre }: Props) => ({ className: "lignes", "data-puce": signe, "data-colonnes": colonnes, style: enBloc(lettre) });

const EDITABLE = { contentEditable: true, suppressContentEditableWarning: true, spellCheck: true, role: "textbox", tabIndex: 0 } as const;

function Zone(props: Props) {
  const { champ, lignes, signe, ecrire } = props;
  const touches = { Enter: refuserVide };
  const { ref, ...actions } = useZone({ champ, lire, ecrire: (texte) => ecrire(texte.split("\n")), touches, paragraphes: true });
  const Balise = signe ? "ul" : "div";
  const reperes = { "data-champ": champ, "data-role": signe ? "puces" : "texte", "data-vide": !lignes.some(Boolean) || undefined };
  const zone = { ...EDITABLE, ...actions, ...attributs(props), ...reperes, onInput: reconstruire };
  return (
    <Balise key={lignes.join("\n")} ref={ref as Ref<HTMLUListElement & HTMLDivElement>} {...zone} aria-multiline aria-label="Texte">
      <Contenu {...props} lignes={lignes.length ? lignes : [""]} />
    </Balise>
  );
}

export default function Lignes(props: Props) {
  const redige = useContext(Redaction);
  const remplies = props.lignes.filter(Boolean);
  if (redige) return <Zone {...props} />;
  if (!remplies.length) return null;
  const Balise = props.signe ? "ul" : "div";
  return (
    <Balise {...attributs(props)}>
      <Contenu {...props} lignes={remplies} />
    </Balise>
  );
}
