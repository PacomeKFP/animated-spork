import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import ChampParle from "@/components/ui/champparle";
import Fichier from "@/components/ui/fichier";
import { useAction } from "@/lib/admin";
import { repartir } from "@/lib/parcours";

type Props = { objectif?: string; nom: string; aide: string; action: string; occupe?: boolean };

const INVITE =
  "Je suis en deuxième année d'école d'ingénieur, j'ai fait un stage dans le photovoltaïque. Je cherche un stage de trois mois à Paris dès avril, dans les énergies renouvelables, parce que…";

/** Ce que la personne cherche, avec un CV si elle le souhaite : les offres repartent de là. */
export default function Depart({ objectif = "", nom, aide, action, occupe }: Props) {
  const [texte, ecrire] = useState(objectif);
  const [fichier, choisir] = useState<File>();
  const { occupe: envoi, message, lancer } = useAction();
  const partir = () =>
    lancer(async () => {
      await repartir(texte.trim(), fichier);
      choisir(undefined);
      return "C'est parti, les offres arrivent.";
    });
  const pret = (texte.trim().length > 7 || fichier) && !envoi && !occupe;
  return (
    <div className="space-y-3">
      <ChampParle grand nom={nom} aide={aide} valeur={texte} changer={ecrire} invite={INVITE}>
        <Fichier fichier={fichier} choisir={choisir} />
      </ChampParle>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={!pret} onClick={partir}>
          {envoi && <LoaderCircle className="animate-spin" />} {action}
        </Button>
        <p role="status" className="text-sm text-douce">
          {occupe ? "Une recherche est en cours." : message}
        </p>
      </div>
    </div>
  );
}
