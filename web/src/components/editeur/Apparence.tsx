import { useState } from "react";
import Partage from "@/components/editeur/Partage";
import DepuisImage from "@/components/themes/DepuisImage";
import Enregistrer from "@/components/themes/Enregistrer";
import Galerie from "@/components/themes/Galerie";
import Reglages from "@/components/themes/Reglages";
import Structure from "@/components/themes/Structure";
import Onglets from "@/components/ui/onglets";
import type { Collection } from "@/lib/collection";
import type { Edition } from "@/lib/edition";
import { oublierMesures } from "@/lib/forme";
import type { Style } from "@/lib/styles";
import { completer } from "@/lib/themes";

const VUES = { galerie: "Galerie", reglages: "Personnaliser" };

export default function Apparence({ edition, collection }: { edition: Edition; collection: Collection }) {
  const [vue, choisir] = useState("galerie");
  const { cv, modifier, partager } = edition;
  const style = completer(cv.style);
  const changer = (morceau: Partial<Style>) => modifier((copie) => Object.assign(copie.style, completer(copie.style), morceau));
  const poser = (nouveau: Partial<Style>) =>
    modifier((copie) => {
      if (copie.style.gabarit) oublierMesures(copie);
      copie.style = completer({ ...nouveau, unePage: style.unePage });
    });
  return (
    <div className="space-y-5">
      <Structure style={style} changer={changer} />
      <Onglets nom="Thème" valeur={vue} options={VUES} choisir={choisir} />
      {vue === "galerie" && <DepuisImage changer={poser} />}
      {vue === "galerie" && <Galerie cv={cv} persos={collection.themes} choisir={poser} retirer={collection.retirer} />}
      {vue === "reglages" && <Reglages style={style} changer={changer} />}
      <Enregistrer style={style} poser={poser} collection={collection} />
      {partager && (
        <Partage
          nom="Utiliser ce style dans tous les CV"
          precision="Tous les CV prendront cette apparence en gardant leurs textes."
          partager={() => partager({ style })}
        />
      )}
    </div>
  );
}
