import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CADRE, creerElement, creerSection, type Forme } from "@/lib/cv";
import type { Edition } from "@/lib/edition";

type Props = { edition: Edition; ouvrir: (id: string) => void };

const NOUVELLES: { titre: string; forme: Forme; libre?: boolean }[] = [
  { titre: "Engagements", forme: "parcours" },
  { titre: "Publications", forme: "liste" },
  { titre: "Centres d'intérêt", forme: "texte" },
  { titre: "Rubrique vide", forme: "parcours" },
  { titre: "Zone de texte libre", forme: "texte", libre: true },
];

export default function AjoutRubrique({ edition, ouvrir }: Props) {
  const ajouter = ({ titre, forme, libre }: (typeof NOUVELLES)[number]) => {
    const intitule = libre || titre === "Rubrique vide" ? "" : titre;
    const section = creerSection(crypto.randomUUID().slice(0, 8), intitule, forme, libre ? "libre" : "corps", [creerElement({ lignes: [""] })]);
    edition.modifier(({ sections }) => sections.push(libre ? { ...section, cadre: CADRE } : section));
    ouvrir(section.id);
  };
  return (
    <div className="flex flex-wrap gap-2">
      {NOUVELLES.map((nouvelle) => (
        <Button key={nouvelle.titre} genre="doux" taille="moyen" onClick={() => ajouter(nouvelle)}>
          <Plus /> {nouvelle.titre}
        </Button>
      ))}
    </div>
  );
}
