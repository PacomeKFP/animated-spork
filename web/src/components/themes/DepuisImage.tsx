import { ImagePlus, Sparkles } from "lucide-react";
import { useState } from "react";
import Attente from "@/components/Attente";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/admin";
import { lireImage } from "@/lib/image";
import { POLICES } from "@/lib/polices";
import { appeler } from "@/lib/session";
import { type Axe, FORMES_DE_THEME, type Style } from "@/lib/styles";
import { useTravail } from "@/lib/travaux";

const LETTRES = Object.keys(POLICES);
const AXES = (["titres", "parcours", "competences", "puces", "ornement"] as Axe[]).map((axe) => [axe, Object.keys(FORMES_DE_THEME[axe].choix)]);
const CHOIX = { ...Object.fromEntries(AXES), police: LETTRES, titrage: LETTRES };

const DETAIL = "Une à deux minutes si le modèle doit redémarrer. Tu peux continuer à modifier le CV.";

type Props = { changer: (style: Partial<Style>) => void };

function Affiner({ apercu, changer }: Props & { apercu: string }) {
  const { occupe, depuis, message, lancer } = useTravail("theme-image");
  const affiner = () =>
    lancer(async () => {
      changer(await appeler<Partial<Style>>("/api/themes/image", "POST", { image: apercu, choix: CHOIX }));
      return "Mise en page et polices ajustées.";
    });
  if (occupe) return <Attente titre="L'IA lit le modèle" detail={DETAIL} depuis={depuis} />;
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-voile p-3">
      <img src={apercu} alt="Modèle importé" className="w-20 rounded-lg shadow-douce" />
      <div className="space-y-2 text-sm">
        <p className="text-douce">{message || "Couleurs et colonnes reprises. L'IA peut aussi reconnaître les polices et les titres."}</p>
        <Button genre="doux" taille="moyen" onClick={affiner}>
          <Sparkles /> Affiner avec l'IA
        </Button>
      </div>
    </div>
  );
}

let dernier = "";

export default function DepuisImage(props: Props) {
  const [apercu, setApercu] = useState(() => dernier);
  const { occupe, message, lancer } = useAction();
  const importer = (fichier?: File) =>
    fichier &&
    lancer(async () => {
      const lu = await lireImage(fichier);
      dernier = lu.apercu;
      setApercu(dernier);
      props.changer(lu.style);
      return "";
    });
  return (
    <div className="space-y-3">
      <label className="flex min-h-16 cursor-pointer items-center gap-3.5 rounded-3xl border border-dashed border-lilas bg-lilas-pale/50 px-5 py-3 transition hover:bg-lilas-pale">
        <ImagePlus className="size-5 flex-none text-lilas-encre" />
        <span className="text-sm">
          <span className="block font-medium">{occupe ? "Lecture du modèle" : "Créer un thème depuis une image"}</span>
          <span className="block text-douce">{message || "Une photo, une capture ou un PDF d'un CV qui te plaît"}</span>
        </span>
        <input type="file" accept="image/*,.pdf" className="sr-only" onChange={({ target }) => importer(target.files?.[0])} />
      </label>
      {apercu && <Affiner {...props} apercu={apercu} />}
    </div>
  );
}
