import { Check, CornerDownLeft, Sparkles } from "lucide-react";
import Attente from "@/components/Attente";
import { Button } from "@/components/ui/button";
import { useAction } from "@/lib/admin";
import { enRedaction, type Offre } from "@/lib/donnees";
import type { Edition } from "@/lib/edition";
import { appeler, signaler } from "@/lib/session";

const ATTENTE = "Tu peux changer de page, le résultat arrivera ici. Le modèle s'éteint entre deux demandes : compte une à deux minutes s'il doit redémarrer.";

const profilDe = ({ sections }: Edition["cv"]) => sections.find(({ id }) => id === "profil")?.elements[0]?.lignes[0];

function Reprendre({ offre, edition }: { offre: Offre; edition: Edition }) {
  if (!offre.redige || profilDe(edition.cv) === offre.profil) return null;
  const placer = () =>
    edition.modifier(({ entete, sections }) => {
      entete.titre = offre.titre_cv;
      const profil = sections.find(({ id }) => id === "profil")?.elements[0];
      if (profil) profil.lignes = [offre.profil];
    });
  return (
    <Button genre="doux" taille="moyen" onClick={placer}>
      <CornerDownLeft /> Placer le texte de l'IA
    </Button>
  );
}

export default function Redaction({ offre, edition }: { offre: Offre; edition: Edition }) {
  const { occupe, message, lancer } = useAction();
  const adapter = () =>
    lancer(async () => {
      await appeler(`/api/moi/offres/${offre.id}/texte`, "POST");
      signaler();
      return "";
    });
  if (enRedaction(offre)) return <Attente titre="L'IA adapte le CV à cette offre" detail={ATTENTE} depuis={(offre.tache?.depuis ?? 0) * 1000} />;
  const echec = message || (offre.tache?.etape === "echec" ? "L'adaptation n'a pas abouti. Tu peux la relancer." : "");
  const constat = offre.redige ? "Intitulé, profil et message adaptés à cette offre." : "Le profil vient de ton CV. L'IA peut l'adapter à cette offre.";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl bg-lilas-pale/60 px-4 py-3">
      <p className="flex flex-1 basis-56 items-center gap-2 text-sm">
        {offre.redige && !echec && <Check className="size-4 flex-none text-mousse-encre" />} {echec || constat}
      </p>
      <Reprendre offre={offre} edition={edition} />
      {!offre.apercu && (
        <Button genre={offre.redige ? "nu" : "doux"} taille="moyen" disabled={occupe} onClick={adapter}>
          <Sparkles /> {offre.redige ? "Réécrire" : "Adapter à cette offre"}
        </Button>
      )}
    </div>
  );
}
