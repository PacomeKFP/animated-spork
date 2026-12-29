import { Check, CopyCheck } from "lucide-react";
import { useState } from "react";
import Confirmation from "@/components/Confirmation";
import { Button } from "@/components/ui/button";

export default function Partage({ nom, precision, partager }: { nom: string; precision: string; partager: () => void }) {
  const [fait, terminer] = useState(false);
  const confirmer = () => {
    partager();
    terminer(true);
  };
  return (
    <Confirmation titre="Appliquer à tous les CV ?" detail={precision} action="Appliquer partout" confirmer={confirmer}>
      <Button genre="pale" taille="moyen">
        {fait ? <Check /> : <CopyCheck />} {fait ? "Appliqué partout" : nom}
      </Button>
    </Confirmation>
  );
}
