import { ImagePlus, Plus, Trash2 } from "lucide-react";
import Partage from "@/components/editeur/Partage";
import { Button } from "@/components/ui/button";
import type { Entete } from "@/lib/cv";
import type { Edition } from "@/lib/edition";
import { reduirePhoto } from "@/lib/photo";
import { viser } from "@/lib/redaction";

export default function EnTeteReglages({ edition: { cv, modifier, partager, contrat } }: { edition: Edition }) {
  const { nom, disponibilite, coordonnees, photo } = cv.entete;
  const changer = (morceau: Partial<Entete>) => modifier(({ entete }) => Object.assign(entete, morceau));
  const choisir = async (image?: File) => image && changer({ photo: await reduirePhoto(image) });
  const ajouter = () => {
    viser({ bloc: "coordonnees", rang: coordonnees.length });
    changer({ coordonnees: [...coordonnees, ""] });
  };
  return (
    <section className="space-y-3 rounded-3xl bg-lilas-pale/60 p-4">
      <h3 className="font-rond font-bold">En-tête</h3>
      <div className="flex flex-wrap items-center gap-2">
        {photo && <img src={photo} alt="Portrait affiché sur le CV" className="size-11 rounded-full object-cover shadow-douce" />}
        <Button asChild genre="doux" taille="moyen">
          <label className="cursor-pointer">
            <ImagePlus /> {photo ? "Changer la photo" : "Photo"}
            <input type="file" accept="image/*" className="sr-only" onChange={({ target }) => choisir(target.files?.[0])} />
          </label>
        </Button>
        {photo && (
          <Button genre="nu" taille="moyen" onClick={() => changer({ photo: "" })}>
            <Trash2 /> Retirer
          </Button>
        )}
        <Button genre="doux" taille="moyen" onClick={ajouter}>
          <Plus /> Coordonnée
        </Button>
      </div>
      {partager && (
        <Partage
          nom="Reprendre dans tous les CV"
          precision={`Nom, coordonnées et photo seront repris partout, la disponibilité dans les CV pour ${contrat === "stage" ? "les stages" : "les emplois"}. Le métier visé reste propre à chaque offre.`}
          partager={() => partager({ entete: { nom, coordonnees, photo }, disponibilite: { [contrat]: disponibilite } })}
        />
      )}
    </section>
  );
}
