import { LoaderCircle, Trash2 } from "lucide-react";
import Confirmation from "@/components/Confirmation";
import { Outil } from "@/components/ui/champs";
import type { Recit } from "@/lib/donnees";
import { ORIGINES, oublier } from "@/lib/parcours";

const ETATS: Record<Recit["etape"], string> = { lecture: "Rangement en cours", pret: "", echec: "Rien n'a pu être rangé, le texte est gardé" };

export default function RecitLu({ recit }: { recit: Recit }) {
  const { origine, date, etape, texte, faits } = recit;
  const jour = new Date(date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const detail = ETATS[etape] || `${faits.length} ${faits.length > 1 ? "informations rangées" : "information rangée"}`;
  return (
    <article className="rounded-3xl bg-voile/60 p-4">
      <header className="flex items-center gap-2 text-sm text-douce">
        {etape === "lecture" && <LoaderCircle className="size-4 animate-spin" />}
        <p className="flex-1">
          {ORIGINES[origine]} le {jour}. {detail}.
        </p>
        <Confirmation
          titre="Effacer ce récit ?"
          detail="Le texte et les informations qui en viennent seront effacés."
          action="Effacer"
          confirmer={() => oublier(recit)}
        >
          <Outil nom="Effacer ce récit">
            <Trash2 />
          </Outil>
        </Confirmation>
      </header>
      <p className="mt-1 max-h-72 overflow-y-auto text-[0.9375rem] leading-relaxed whitespace-pre-line">
        {texte || faits.map(({ nom, valeur }) => `${nom} : ${valeur}`).join("\n")}
      </p>
    </article>
  );
}
