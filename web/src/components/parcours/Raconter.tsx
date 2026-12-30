import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import ChampParle from "@/components/ui/champparle";
import { useAction } from "@/lib/admin";
import { raconter } from "@/lib/parcours";

const INVITE = "Un projet absent de ton CV, ce qui te motive, ton permis, ta mobilité, ce que tu préfères mettre en avant ou taire…";

export default function Raconter() {
  const [texte, ecrire] = useState("");
  const { occupe, message, lancer } = useAction();
  const ajouter = () =>
    lancer(async () => {
      await raconter(texte.trim());
      ecrire("");
      return "C'est noté. L'IA range tes informations à côté.";
    });
  return (
    <div className="space-y-3">
      <ChampParle
        grand
        nom="Raconte ce qui compte"
        aide="L'IA s'en sert pour adapter tes CV, et ton agent pour remplir les formulaires. Ton récit reste gardé tel quel."
        valeur={texte}
        changer={ecrire}
        invite={INVITE}
      >
        <Button taille="moyen" disabled={occupe || texte.trim().length < 3} onClick={ajouter}>
          <Plus /> Ajouter
        </Button>
      </ChampParle>
      <p role="status" className="text-sm text-douce">
        {message}
      </p>
    </div>
  );
}
