import { ExternalLink, FilePlus, Link2, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import AjoutAnnonce from "@/components/admin/AjoutAnnonce";
import Reproduire from "@/components/admin/Reproduire";
import Confirmation from "@/components/Confirmation";
import Copier from "@/components/Copier";
import Progression from "@/components/Progression";
import { Outil } from "@/components/ui/champs";
import { Monogramme, Puce } from "@/components/ui/reperes";
import { enCours, type Personne as Fiche, useAction } from "@/lib/admin";
import { reprendreCv } from "@/lib/importation";
import { appeler, lienPersonnel } from "@/lib/session";

type Props = { personne: Fiche; recharger: () => Promise<void> };

function Resume({ personne: { nom, quete, offres, postulees, etat } }: Pick<Props, "personne">) {
  return (
    <div className="flex min-w-0 flex-1 basis-80 items-center gap-4">
      <Monogramme nom={nom} className="size-13 rounded-full" />
      <div className="min-w-0 space-y-1">
        <p className="font-rond text-lg leading-tight font-bold">{nom}</p>
        <p className="truncate text-sm text-douce">{quete}</p>
        <div className="flex flex-wrap gap-1.5">
          <Puce genre="lilas">{offres} offres</Puce>
          {postulees > 0 && <Puce genre="mousse">{postulees} postulées</Puce>}
          {["pret", "erreur"].includes(etat.etape) && !!etat.depuis && (
            <Puce>Recherche du {new Date(etat.depuis * 1000).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}</Puce>
          )}
          {["erreur", "accueil"].includes(etat.etape) && <Puce genre={etat.etape === "erreur" ? "argile" : "mousse"}>{etat.detail}</Puce>}
        </div>
      </div>
    </div>
  );
}

function Prudents({ personne: { nom }, agir }: Pick<Props, "personne"> & { agir: (suite: string, method: string) => () => void }) {
  return (
    <>
      <Confirmation
        titre="Changer le lien ?"
        detail={`L'ancien lien de ${nom} cessera de fonctionner.`}
        action="Changer le lien"
        confirmer={agir("/lien", "POST")}
      >
        <Outil nom="Changer le lien">
          <Link2 />
        </Outil>
      </Confirmation>
      <Confirmation
        titre="Supprimer cet espace ?"
        detail={`Le CV, les offres et le suivi de ${nom} seront effacés définitivement.`}
        action="Supprimer"
        confirmer={agir("", "DELETE")}
      >
        <Outil nom="Supprimer">
          <Trash2 />
        </Outil>
      </Confirmation>
    </>
  );
}

function Outils({ personne, recharger, coller }: Props & { coller: () => void }) {
  const { occupe, message, lancer } = useAction();
  const agir = (suite: string, method: string) => () =>
    lancer(async () => {
      await appeler(`/api/admin/personnes/${personne.cle}${suite}`, method);
      await recharger();
      return "";
    });
  const reproduire = (fichier: File) =>
    lancer(async () => {
      const cv = await reprendreCv(fichier);
      if (!cv) return "Ce PDF n'a pas pu être reproduit : son texte doit pouvoir se sélectionner.";
      await appeler(`/api/admin/personnes/${personne.cle}/cv`, "PUT", cv);
      return "Ce CV est maintenant la base de ses offres, sauf pour les CV déjà retouchés.";
    });
  const bloque = occupe || enCours(personne.etat);
  return (
    <div className="flex flex-wrap items-center gap-0.5">
      <Copier texte={lienPersonnel(personne.jeton)} nom="Copier le lien" />
      <Outil nom="Ouvrir son espace" onClick={() => window.open(lienPersonnel(personne.jeton), "_blank", "noreferrer")}>
        <ExternalLink />
      </Outil>
      <Outil nom="Chercher de nouvelles offres" disabled={bloque || personne.etat.etape === "accueil"} onClick={agir("/actualiser", "POST")}>
        <RefreshCw />
      </Outil>
      <Outil nom="Coller une annonce" disabled={bloque || !personne.offres} onClick={coller}>
        <FilePlus />
      </Outil>
      <Reproduire occupe={occupe} choisir={reproduire} />
      <Prudents personne={personne} agir={agir} />
      {message && <p className="w-full text-sm">{message}</p>}
    </div>
  );
}

export default function Personne(props: Props) {
  const { personne, recharger } = props;
  const [ouverte, ouvrir] = useState(false);
  return (
    <li className="carte flex animate-in flex-wrap items-center gap-4 p-5 duration-300 fade-in-0 slide-in-from-top-2">
      <Resume personne={personne} />
      <Outils {...props} coller={() => ouvrir(!ouverte)} />
      {enCours(personne.etat) && <Progression etat={personne.etat} className="w-full bg-voile/60" />}
      {ouverte && <AjoutAnnonce cle={personne.cle} recharger={recharger} fermer={() => ouvrir(false)} />}
    </li>
  );
}
