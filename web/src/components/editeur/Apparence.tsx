import { Save } from "lucide-react";
import { useState } from "react";
import Partage from "@/components/editeur/Partage";
import DepuisImage from "@/components/themes/DepuisImage";
import Galerie from "@/components/themes/Galerie";
import Reglages from "@/components/themes/Reglages";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import Onglets from "@/components/ui/onglets";
import type { Edition } from "@/lib/edition";
import { useFiche } from "@/lib/memoire";
import type { Style, Theme } from "@/lib/styles";
import { completer } from "@/lib/themes";

const VUES = { galerie: "Galerie", reglages: "Personnaliser" };
const AUCUN: Theme[] = [];

function Enregistrer({ enregistrer }: { enregistrer: (nom: string) => void }) {
  const [nom, nommer] = useState("");
  const valider = () => {
    enregistrer(nom.trim());
    nommer("");
  };
  return (
    <section className="flex items-end gap-2 rounded-3xl bg-voile p-4">
      <div className="flex-1">
        <Champ nom="Garder ce thème" invite="Nom du thème" valeur={nom} changer={nommer} />
      </div>
      <Button disabled={!nom.trim()} onClick={valider}>
        <Save /> Garder
      </Button>
    </section>
  );
}

function useThemes({ cv, modifier }: Edition) {
  const [miens, garder] = useFiche("themes", AUCUN);
  const style = completer(cv.style);
  const poser = (nouveau: Style) =>
    modifier((copie) => {
      copie.style = { ...nouveau, unePage: style.unePage };
    });
  const enregistrer = (nom: string) => {
    const cle = `perso-${crypto.randomUUID().slice(0, 8)}`;
    const theme = { cle, nom, genre: "Mes thèmes", style: { ...style, modele: cle } };
    garder([theme, ...miens]);
    poser(theme.style);
  };
  const retirer = (cle: string) => garder(miens.filter((theme) => theme.cle !== cle));
  return { miens, style, poser, enregistrer, retirer };
}

export default function Apparence({ edition }: { edition: Edition }) {
  const [vue, choisir] = useState("galerie");
  const { miens, style, poser, enregistrer, retirer } = useThemes(edition);
  const changer = (morceau: Partial<Style>) => edition.modifier((copie) => Object.assign(copie.style, style, morceau));
  return (
    <div className="space-y-6">
      <Onglets nom="Thème" valeur={vue} options={VUES} choisir={choisir} />
      {vue === "galerie" && <DepuisImage style={style} changer={poser} />}
      {vue === "galerie" && <Galerie cv={edition.cv} persos={[...miens, ...edition.themes]} choisir={poser} retirer={retirer} />}
      {vue === "reglages" && <Reglages style={style} changer={changer} />}
      {vue === "reglages" && <Enregistrer enregistrer={enregistrer} />}
      <Partage
        nom="Utiliser ce style dans tous les CV"
        precision="Le thème, les couleurs, les polices et les espacements seront repris dans tous les CV. Les textes ne changent pas."
        partager={() => edition.partager({ style })}
      />
    </div>
  );
}
