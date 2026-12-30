import Onglets from "@/components/ui/onglets";
import type { Style } from "@/lib/styles";

const DISPOSITIONS = { simple: "Aucune", gauche: "À gauche", droite: "À droite" };
const ALIGNEMENTS = { gauche: "À gauche", centre: "Centré", droite: "À droite" };

type Props = { style: Style; changer: (morceau: Partial<Style>) => void };

export default function Structure({ style, changer }: Props) {
  const centre = style.entete === "centre" || style.alignement === "centre";
  const aligner = (alignement: string) => changer({ alignement, ...(style.entete === "centre" && alignement !== "centre" && { entete: "simple" }) });
  return (
    <section className="space-y-3 text-sm">
      <div className="space-y-1.5">
        <h3 className="px-1 font-medium">Colonne latérale</h3>
        <Onglets nom="Colonne latérale" valeur={style.disposition} options={DISPOSITIONS} choisir={(disposition) => changer({ disposition })} />
      </div>
      <div className="space-y-1.5">
        <h3 className="px-1 font-medium">Nom et titre</h3>
        <Onglets nom="Nom et titre" valeur={centre ? "centre" : style.alignement} options={ALIGNEMENTS} choisir={aligner} />
      </div>
    </section>
  );
}
