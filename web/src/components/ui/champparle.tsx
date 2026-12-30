import { cn } from "cn";
import { LoaderCircle, Mic, Square } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Texte } from "@/components/ui/champs";
import { useDictee } from "@/lib/dictee";

type Props = { nom: string; valeur: string; changer: (valeur: string) => void; aide?: string; invite?: string; grand?: boolean; children?: ReactNode };

/** Texte à écrire ou à dicter : la dictée s'ajoute à la suite. */
export default function ChampParle({ valeur, changer, children, ...reste }: Props) {
  const courante = useRef(valeur);
  useEffect(() => {
    courante.current = valeur;
  }, [valeur]);
  const { actif, volume, attente, message, basculer } = useDictee((texte) => {
    courante.current = `${courante.current} ${texte}`.trim();
    changer(courante.current);
  });
  const etat = message || (actif ? "Je t'écoute, le texte s'écrit pendant que tu parles." : attente ? "Écriture du dernier passage" : "");
  return (
    <div className="space-y-3">
      <Texte {...reste} valeur={valeur} changer={changer} />
      <div className="flex flex-wrap items-center gap-2">
        <Button genre={actif ? "danger" : "doux"} taille="moyen" aria-pressed={actif} onClick={basculer} className="relative">
          {actif && (
            <span
              aria-hidden
              className="absolute inset-0 -z-10 rounded-full bg-argile/40 transition-transform duration-100"
              style={{ transform: `scale(${1 + Math.min(0.35, volume * 3)})` }}
            />
          )}
          {actif ? <Square /> : <Mic />} {actif ? "Arrêter" : "Dicter"}
        </Button>
        {children}
        <p role="status" className={cn("flex items-center gap-2 text-sm text-douce", message && "text-argile-encre")}>
          {attente > 0 && <LoaderCircle className="size-4 animate-spin" />} {etat}
        </p>
      </div>
    </div>
  );
}
