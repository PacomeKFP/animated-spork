import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import Partage from "@/components/editeur/Partage";
import { Button } from "@/components/ui/button";
import { Bascule, Choix, Outil } from "@/components/ui/champs";
import { type ChampEntete, type Entete, RANGS } from "@/lib/cv";
import type { Edition } from "@/lib/edition";
import { enOptions } from "@/lib/options";
import { reduirePhoto } from "@/lib/photo";
import { viser } from "@/lib/redaction";
import { FORMES_DE_THEME, type Style } from "@/lib/styles";
import { completer } from "@/lib/themes";

const NOMS: Record<ChampEntete, string> = { titre: "Métier visé", nom: "Prénom et nom", disponibilite: "Disponibilité", coordonnees: "Coordonnées" };
type Reglage = { entete: Entete; changer: (morceau: Partial<Entete>) => void };

/** Ordre des lignes de l'en-tête : le premier du nom ou du métier est écrit en grand. */
function Ordre({ entete: { rangs = RANGS }, changer }: Reglage) {
  const bouger = (rang: number, pas: number) => {
    const suite = rangs.map((ligne) => [...ligne]);
    suite.splice(rang + pas, 0, ...suite.splice(rang, 1));
    changer({ rangs: suite });
  };
  return (
    <ul aria-label="Ordre de l'en-tête" className="rounded-2xl bg-papier/70 py-1">
      {rangs.map((ligne, rang) => (
        <li key={ligne.join()} className="flex min-h-9 items-center pr-1 pl-3.5 text-sm">
          <span className="flex-1">{ligne.map((champ) => NOMS[champ]).join(" et ")}</span>
          <Outil nom="Monter" disabled={!rang} onClick={() => bouger(rang, -1)}>
            <ArrowUp />
          </Outil>
          <Outil nom="Descendre" disabled={rang === rangs.length - 1} onClick={() => bouger(rang, 1)}>
            <ArrowDown />
          </Outil>
        </li>
      ))}
    </ul>
  );
}

function Portrait({ entete: { photo, photoGauche }, changer }: Reglage) {
  const choisir = async (image?: File) => image && changer({ photo: await reduirePhoto(image) });
  return (
    <div className="flex flex-wrap items-center gap-2">
      {photo && <img src={photo} alt="Portrait affiché sur le CV" className="size-11 rounded-full object-cover shadow-douce" />}
      <Button asChild genre="doux" taille="moyen">
        <label className="cursor-pointer">
          <ImagePlus /> {photo ? "Changer la photo" : "Photo"}
          <input type="file" accept="image/*" className="sr-only" onChange={({ target }) => choisir(target.files?.[0])} />
        </label>
      </Button>
      {photo && (
        <>
          <Button genre="doux" taille="moyen" onClick={() => changer({ photoGauche: !photoGauche })}>
            {photoGauche ? "À droite" : "À gauche"}
          </Button>
          <Button genre="nu" taille="moyen" onClick={() => changer({ photo: "" })}>
            <Trash2 /> Retirer
          </Button>
        </>
      )}
    </div>
  );
}

function Coordonnees({ entete: { coordonnees }, changer, style, habiller }: Reglage & { style: Style; habiller: (morceau: Partial<Style>) => void }) {
  const ajouter = () => {
    viser({ champ: `entete.coordonnees.${coordonnees.length}`, debut: 0 });
    changer({ coordonnees: [...coordonnees, ""] });
  };
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Choix nom="Coordonnées" valeur={style.contact} options={enOptions(FORMES_DE_THEME.contact.choix)} changer={(contact) => habiller({ contact })} />
        <Choix
          nom="Séparation"
          valeur={style.separateur}
          options={enOptions(FORMES_DE_THEME.separateur.choix)}
          changer={(separateur) => habiller({ separateur })}
        />
      </div>
      <Bascule nom="Icônes devant les coordonnées" actif={style.icones} changer={(icones) => habiller({ icones })} />
      <Button genre="doux" taille="moyen" onClick={ajouter}>
        <Plus /> Coordonnée
      </Button>
    </>
  );
}

export default function EnTeteReglages({ edition: { cv, modifier, partager, contrat } }: { edition: Edition }) {
  const { nom, disponibilite, coordonnees, photo, photoGauche, rangs, reglages } = cv.entete;
  const changer = (morceau: Partial<Entete>) => modifier(({ entete }) => Object.assign(entete, morceau));
  const habiller = (morceau: Partial<Style>) => modifier((copie) => Object.assign(copie.style, completer(copie.style), morceau));
  const reglage = { entete: cv.entete, changer };
  return (
    <section className="space-y-3 rounded-3xl bg-lilas-pale/60 p-4">
      <h3 className="font-rond font-bold">En-tête</h3>
      <Ordre {...reglage} />
      <Coordonnees {...reglage} style={completer(cv.style)} habiller={habiller} />
      <Portrait {...reglage} />
      {partager && (
        <Partage
          nom="Reprendre dans tous les CV"
          precision={`Le nom, les coordonnées, la photo, l'ordre et la disponibilité pour ${contrat === "stage" ? "les stages" : "les emplois"} seront repris, sans changer le métier visé.`}
          partager={() => partager({ entete: { nom, coordonnees, photo, photoGauche, rangs, reglages }, disponibilite: { [contrat]: disponibilite } })}
        />
      )}
    </section>
  );
}
