import { Check, CornerDownLeft, Sparkles } from "lucide-react";
import Attente from "@/components/Attente";
import { Button } from "@/components/ui/button";
import { enRedaction, type Offre } from "@/lib/donnees";
import type { Edition } from "@/lib/edition";
import { appeler, signaler } from "@/lib/session";
import { useTravail } from "@/lib/travaux";

const ATTENTE = "Tu peux continuer à parcourir les offres pendant ce temps.";

const SUR_SITE = "Ouvre l'annonce sur son site pour adapter ton CV à ses missions.";

const profilDe = ({ sections }: Edition["cv"]) => sections.find(({ id }) => id === "profil")?.elements[0]?.lignes[0];

function Reprendre({ offre, edition }: { offre: Offre; edition: Edition }) {
  if (!offre.redige || !offre.profil || profilDe(edition.cv) === offre.profil) return null;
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
  const { occupe, depuis, message, lancer } = useTravail(`texte-${offre.id}`);
  const adapter = () =>
    lancer(async () => {
      await appeler(`/api/moi/offres/${offre.id}/texte`, "POST");
      await signaler();
      return "";
    });
  if (occupe || enRedaction(offre)) {
    return <Attente titre="Ton CV s'adapte à cette offre" detail={ATTENTE} depuis={occupe ? depuis : (offre.tache?.depuis ?? 0) * 1000} />;
  }
  const echec = message || (offre.tache?.etape === "echec" ? "L'adaptation a échoué, relance-la dans un instant." : "");
  const constat = offre.apercu ? SUR_SITE : offre.redige ? "Ton CV est adapté à cette offre." : "Laisse l'IA adapter ton profil aux missions de cette offre.";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-3xl bg-lilas-pale/60 px-4 py-3">
      <p className="flex flex-1 basis-56 items-center gap-2 text-sm">
        {offre.redige && !echec && <Check className="size-4 flex-none text-mousse-encre" />} {echec || constat}
      </p>
      <Reprendre offre={offre} edition={edition} />
      {!offre.apercu && (
        <Button genre={offre.redige ? "nu" : "doux"} taille="moyen" onClick={adapter}>
          <Sparkles /> {offre.redige ? "Réécrire" : "Adapter mon CV"}
        </Button>
      )}
    </div>
  );
}
