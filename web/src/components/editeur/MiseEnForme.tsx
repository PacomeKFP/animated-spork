import { Bold, Italic, Palette, RemoveFormatting, Underline } from "lucide-react";
import { useEffect, useState } from "react";

const COMMANDES = [
  { nom: "Gras", Icone: Bold, commande: "bold" },
  { nom: "Italique", Icone: Italic, commande: "italic" },
  { nom: "Souligné", Icone: Underline, commande: "underline" },
  { nom: "Couleur d'accent", Icone: Palette, commande: "foreColor" },
  { nom: "Retirer la mise en forme", Icone: RemoveFormatting, commande: "removeFormat" },
];

const zone = () => {
  const noeud = getSelection()?.anchorNode;
  return (noeud instanceof Element ? noeud : noeud?.parentElement)?.closest<HTMLElement>(".feuille [contenteditable]");
};

function mettreEnForme(commande: string) {
  const accent = zone() && getComputedStyle(zone() as HTMLElement).getPropertyValue("--accent");
  document.execCommand("styleWithCSS", false, "false");
  document.execCommand(commande, false, commande === "foreColor" ? (accent ?? "") : undefined);
}

function useSelection() {
  const [place, setPlace] = useState<{ left: number; top: number } | null>(null);
  useEffect(() => {
    const suivre = () => {
      const selection = getSelection();
      if (!selection || selection.isCollapsed || !zone()) return setPlace(null);
      const { left, width, top } = selection.getRangeAt(0).getBoundingClientRect();
      setPlace({ left: Math.max(130, Math.min(innerWidth - 130, left + width / 2)), top: Math.max(56, top - 8) });
    };
    document.addEventListener("selectionchange", suivre);
    return () => document.removeEventListener("selectionchange", suivre);
  }, []);
  return place;
}

export default function MiseEnForme() {
  const place = useSelection();
  if (!place) return null;
  return (
    <div role="toolbar" aria-label="Mise en forme" className="bulle fixed flex -translate-x-1/2 -translate-y-full rounded-full! p-1!" style={place}>
      {COMMANDES.map(({ nom, Icone, commande }) => (
        <button
          key={nom}
          type="button"
          aria-label={nom}
          title={nom}
          onMouseDown={(evenement) => evenement.preventDefault()}
          onClick={() => mettreEnForme(commande)}
          className="grid size-9 place-items-center rounded-full hover:bg-voile [&_svg]:size-4"
        >
          <Icone />
        </button>
      ))}
    </div>
  );
}
