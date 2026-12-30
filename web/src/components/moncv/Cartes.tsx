import { Copy, EllipsisVertical, type LucideIcon, PenLine, Star, Trash2, Type } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { type ReactNode, useState } from "react";
import Confirmation from "@/components/Confirmation";
import Miniature from "@/components/cv/Miniature";
import { Button } from "@/components/ui/button";
import { Champ } from "@/components/ui/champs";
import { type Dossier, garder, promouvoir, renommer, retirer, useCvGarde } from "@/lib/classeur";
import type { CvDocument } from "@/lib/cv";
import type { Offre } from "@/lib/donnees";

function Carte({ cv, nom, detail, ouvrir, children }: { cv: CvDocument; nom: string; detail: string; ouvrir: () => void; children?: ReactNode }) {
  return (
    <article className="group relative">
      <button type="button" onClick={ouvrir} className="block w-full text-left">
        <Miniature cv={cv} className="transition duration-200 group-hover:-translate-y-0.5 group-hover:shadow-haute" />
        <span className="mt-2 block truncate px-1 font-medium">{nom}</span>
        <span className="block truncate px-1 text-[0.8125rem] text-douce">{detail}</span>
      </button>
      {children}
    </article>
  );
}

type Action = { nom: string; Icone: LucideIcon; agir: () => void; grave?: boolean };

function Menu({ actions }: { actions: Action[] }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button genre="doux" taille="rond" aria-label="Actions sur ce CV" className="absolute top-2 right-2">
          <EllipsisVertical />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={6} className="bulle min-w-60 animate-in fade-in-0 zoom-in-96">
          {actions.map(({ nom, Icone, agir, grave }) => (
            <DropdownMenu.Item
              key={nom}
              onSelect={agir}
              className={`flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 text-[0.9375rem] outline-none data-highlighted:bg-voile ${grave ? "text-argile-encre" : ""}`}
            >
              <Icone className="size-4" /> {nom}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function Renommer({ dossier, ouverte, fermer }: { dossier: Dossier; ouverte: boolean; fermer: () => void }) {
  const [nom, nommer] = useState(dossier.nom);
  return (
    <Confirmation
      titre="Renommer ce CV"
      detail="Un nom qui te parle : CV en anglais, CV conseil."
      action="Renommer"
      confirmer={() => renommer(dossier.cle, nom.trim() || dossier.nom)}
      ouverte={ouverte}
      changer={(ouvert) => !ouvert && fermer()}
      corps={<Champ nom="Nom du CV" valeur={nom} changer={nommer} />}
    />
  );
}

export function CarteLibre({ dossier, principal, ouvrir }: { dossier: Dossier; principal: CvDocument; ouvrir: (cle: string) => void }) {
  const cv = useCvGarde(dossier.cle);
  const [demande, demander] = useState<"nom" | "retrait" | "">("");
  if (!cv) return null;
  const actions: Action[] = [
    { nom: "Modifier", Icone: PenLine, agir: () => ouvrir(dossier.cle) },
    { nom: "En faire mon CV principal", Icone: Star, agir: () => promouvoir(cv, principal) },
    { nom: "Renommer", Icone: Type, agir: () => demander("nom") },
    { nom: "Dupliquer", Icone: Copy, agir: () => garder(cv, `${dossier.nom}, copie`) },
    { nom: "Supprimer", Icone: Trash2, agir: () => demander("retrait"), grave: true },
  ];
  const detail = dossier.date ? `Rangé le ${new Date(dossier.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long" })}` : "Rangé dans Mes CV";
  return (
    <Carte cv={cv} nom={dossier.nom} detail={detail} ouvrir={() => ouvrir(dossier.cle)}>
      <Menu actions={actions} />
      <Renommer dossier={dossier} ouverte={demande === "nom"} fermer={() => demander("")} />
      <Confirmation
        titre={`Supprimer « ${dossier.nom} » ?`}
        detail="Ce CV sera effacé. Les CV des offres ne changent pas."
        action="Supprimer"
        confirmer={() => retirer(dossier.cle)}
        ouverte={demande === "retrait"}
        changer={(ouvert) => !ouvert && demander("")}
      />
    </Carte>
  );
}

export function CarteOffre({ offre, ouvrir }: { offre: Offre; ouvrir: (id: string) => void }) {
  const cv = useCvGarde(`cv-${offre.id}`);
  return cv && <Carte cv={cv} nom={offre.entreprise} detail={offre.titre} ouvrir={() => ouvrir(offre.id)} />;
}
