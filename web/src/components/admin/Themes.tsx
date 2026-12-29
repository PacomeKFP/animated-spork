import Atelier from "@/components/editeur/Atelier";
import { ranger } from "@/lib/collection";
import { useDocument } from "@/lib/edition";
import { EXEMPLE } from "@/lib/exemple";
import { appeler } from "@/lib/session";
import type { Theme } from "@/lib/styles";

type Props = { themes: Theme[]; recharger: () => Promise<void> };
const AUCUN: Theme[] = [];

export default function Themes({ themes, recharger }: Props) {
  const document = useDocument("modele-admin", EXEMPLE);
  const publier = async (liste: Theme[]) => {
    await appeler("/api/admin/themes", "PUT", liste);
    await recharger();
  };
  const collection = {
    themes,
    garder: (theme: Theme) => publier(ranger(themes, theme)),
    retirer: (cle: string) => publier(themes.filter((theme) => theme.cle !== cle)),
    intitule: "Proposer ce thème à tous",
  };
  return (
    <Atelier edition={{ ...document, propose: EXEMPLE, contrat: "stage", themes: AUCUN }} titre="CV d'exemple" fichier="Exemple" collection={collection} />
  );
}
