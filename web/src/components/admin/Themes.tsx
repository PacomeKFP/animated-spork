import { Share2 } from "lucide-react";
import { useState } from "react";
import Feuille from "@/components/cv/Feuille";
import DepuisImage from "@/components/themes/DepuisImage";
import Galerie from "@/components/themes/Galerie";
import Reglages from "@/components/themes/Reglages";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import Onglets from "@/components/ui/onglets";
import { useAction } from "@/lib/admin";
import { EXEMPLE } from "@/lib/exemple";
import { appeler } from "@/lib/session";
import type { Style, Theme } from "@/lib/styles";
import { completer } from "@/lib/themes";

const VUES = { galerie: "Galerie", reglages: "Personnaliser" };
const GENRE = "Mes thèmes";
type Props = { themes: Theme[]; recharger: () => Promise<void> };

function Partager({ partager }: { partager: (nom: string) => Promise<string> }) {
  const [nom, nommer] = useState("");
  const { occupe, message, lancer } = useAction();
  const valider = () =>
    lancer(async () => {
      const reponse = await partager(nom.trim());
      nommer("");
      return reponse;
    });
  return (
    <section className="space-y-2 rounded-3xl bg-lilas-pale/60 p-4">
      <div className="flex items-end gap-2">
        <div className="flex-1">
          <Champ nom="Proposer ce thème à tous" invite="Nom du thème" valeur={nom} changer={nommer} />
        </div>
        <Button disabled={occupe || !nom.trim()} onClick={valider}>
          <Share2 /> Partager
        </Button>
      </div>
      {message && <p className="px-1 text-sm">{message}</p>}
    </section>
  );
}

export default function Themes({ themes, recharger }: Props) {
  const [vue, choisir] = useState("galerie");
  const [style, poser] = useState<Style>(EXEMPLE.style);
  const envoyer = async (liste: Theme[]) => {
    await appeler("/api/admin/themes", "PUT", liste);
    await recharger();
  };
  const partager = async (nom: string) => {
    const cle = `partage-${crypto.randomUUID().slice(0, 8)}`;
    await envoyer([{ cle, nom, genre: GENRE, style: { ...completer(style), modele: cle } }, ...themes]);
    return "Thème disponible dans l'éditeur de chaque personne.";
  };
  const cv = { ...EXEMPLE, style };
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_1.1fr]">
      <section className="carte space-y-6 p-6">
        <Onglets nom="Thèmes" valeur={vue} options={VUES} choisir={choisir} />
        {vue === "galerie" && <DepuisImage style={style} changer={poser} />}
        {vue === "galerie" && <Galerie cv={cv} persos={themes} choisir={poser} retirer={(cle) => envoyer(themes.filter((theme) => theme.cle !== cle))} />}
        {vue === "reglages" && <Reglages style={style} changer={(morceau) => poser({ ...style, ...morceau })} />}
      </section>
      <div className="space-y-5 lg:sticky lg:top-0">
        <Partager partager={partager} />
        <Feuille cv={cv} />
      </div>
    </div>
  );
}
