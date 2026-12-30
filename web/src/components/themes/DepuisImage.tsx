import { ImagePlus, Sparkles } from "lucide-react";
import { useState } from "react";
import Attente from "@/components/Attente";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/admin";
import { lireImage } from "@/lib/image";
import { reprendreCv } from "@/lib/importation";
import { appeler } from "@/lib/session";
import type { Style } from "@/lib/styles";
import { useTravail } from "@/lib/travaux";

const DETAIL = "Tu peux continuer à modifier le CV pendant ce temps.";

type Lecture = Awaited<ReturnType<typeof lireImage>>;
type Props = { changer: (style: Partial<Style>) => void };

function Affiner({ lecture: { apercu, choix }, changer }: Props & { lecture: Lecture }) {
  const { occupe, depuis, message, lancer } = useTravail("theme-image");
  const affiner = () =>
    lancer(async () => {
      changer(await appeler<Partial<Style>>("/api/themes/image", "POST", { image: apercu, choix }));
      return "Le thème est ajusté.";
    });
  if (occupe) return <Attente titre="Le thème se précise" detail={DETAIL} depuis={depuis} />;
  return (
    <div className="flex items-center gap-4 rounded-3xl bg-voile p-3">
      <img src={apercu} alt="Modèle importé" className="w-20 rounded-lg shadow-douce" />
      <div className="space-y-2 text-sm">
        <p className="text-douce">{message || "Laisse l'IA rapprocher encore les détails du modèle."}</p>
        <Button genre="doux" taille="moyen" onClick={affiner}>
          <Sparkles /> Affiner avec l'IA
        </Button>
      </div>
    </div>
  );
}

let derniere: Lecture | null = null;

/** Un modèle donne ses polices, tailles, marges et couleurs ; ses dessins restent dans son fichier. */
const enTheme = ({ gabarit, ...style }: Style): Style => ({
  ...style,
  modele: `perso-${crypto.randomUUID().slice(0, 8)}`,
  gabarit: gabarit && { ...gabarit, traces: undefined },
});

export default function DepuisImage(props: Props) {
  const [lecture, retenir] = useState(() => derniere);
  const { occupe, message, lancer } = useAction();
  const importer = (fichier?: File) =>
    fichier &&
    lancer(async () => {
      const modele = await reprendreCv(fichier);
      const lu = modele ? null : await lireImage(fichier);
      derniere = lu;
      retenir(lu);
      props.changer(modele ? enTheme(modele.style) : (lu as Lecture).style);
      return modele ? "Le style de ce PDF est repris à l'identique." : "";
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
      {lecture && <Affiner {...props} lecture={lecture} />}
    </div>
  );
}
