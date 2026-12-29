import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export default function Copier({ texte, nom }: { texte: string; nom: string }) {
  const [copie, setCopie] = useState(false);
  const lancer = async () => {
    await navigator.clipboard.writeText(texte);
    setCopie(true);
    setTimeout(() => setCopie(false), 1600);
  };
  return (
    <Button genre="pale" taille="moyen" onClick={lancer}>
      {copie ? <Check /> : <Copy />} {copie ? "Copié" : nom}
    </Button>
  );
}
