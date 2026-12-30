import { Bookmark, Bot, CheckCircle2, CircleSlash, Compass, FileText, Layers, type LucideIcon, NotebookPen, PenLine } from "lucide-react";
import Lateral, { Entree, Groupe } from "@/components/Lateral";
import type { Profil } from "@/lib/donnees";
import type { Recherche } from "@/lib/filtres";
import { STATUTS, type Statut, type Suivi } from "@/lib/suivi";

export type Page = "offres" | "cv" | "parcours" | "agent";
type Props = { profil: Profil; recherche: Recherche; suivi: Suivi; page: Page; aller: (page: Page) => void; modifier: (morceau: Partial<Recherche>) => void };

const ICONES: Record<Statut, LucideIcon> = { etudier: Compass, preparer: PenLine, postule: CheckCircle2, ecarte: CircleSlash };
const COURTS: Partial<Record<Statut, string>> = { preparer: "En cours" };

function Statuts({ profil: { offres }, recherche, suivi, page, modifier }: Props) {
  const compter = (statut: string) => offres.filter(({ id }) => (suivi[id] ?? "etudier") === statut).length;
  const lie = (statut: Statut | "") => ({ actif: page === "offres" && recherche.statut === statut, choisir: () => modifier({ statut }) });
  return (
    <Groupe titre="Mes offres">
      <Entree nom="Toutes" court="Offres" Icone={Layers} total={offres.length} {...lie("")} />
      {(Object.keys(STATUTS) as Statut[]).map((cle) => (
        <Entree key={cle} nom={STATUTS[cle]} court={COURTS[cle]} Icone={ICONES[cle]} total={compter(cle)} {...lie(cle)} />
      ))}
    </Groupe>
  );
}

function Metiers({ profil: { metiers, offres }, recherche, page, modifier }: Props) {
  const compter = (cle: string) => offres.filter(({ famille }) => famille === cle).length;
  return (
    <Groupe detaille titre="Métiers">
      {Object.entries(metiers).map(([cle, nom]) => (
        <Entree
          key={cle}
          nom={nom}
          Icone={Bookmark}
          total={compter(cle)}
          actif={page === "offres" && recherche.famille === cle}
          choisir={() => modifier({ famille: recherche.famille === cle ? "" : cle })}
        />
      ))}
    </Groupe>
  );
}

export default function Barre(props: Props) {
  const { questions } = props.profil.agent;
  return (
    <Lateral sousTitre={props.profil.nom}>
      <Groupe titre="Mon espace">
        <Entree nom="Mes CV" Icone={FileText} actif={props.page === "cv"} choisir={() => props.aller("cv")} />
        <Entree nom="Mon parcours" court="Parcours" Icone={NotebookPen} actif={props.page === "parcours"} choisir={() => props.aller("parcours")} />
        <Entree nom="Mon agent" court="Agent" Icone={Bot} attente={questions.length} actif={props.page === "agent"} choisir={() => props.aller("agent")} />
      </Groupe>
      <Statuts {...props} />
      <Metiers {...props} />
    </Lateral>
  );
}
