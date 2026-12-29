import { annoncer, brancher, type Fiche, fiches, ouvrir, vider } from "@/lib/memoire";
import { appeler } from "@/lib/session";

const PAUSE = 700;
const minuteurs = new Map<string, number>();
const envois = new Map<string, Promise<void>>();

function envoyer(cle: string) {
  clearTimeout(minuteurs.get(cle));
  minuteurs.delete(cle);
  const envoi = (envois.get(cle) ?? Promise.resolve())
    .then(() => appeler(`/api/moi/notes/${cle}`, "PUT", fiches.get(cle)))
    .then(
      () => annoncer("compte"),
      () => annoncer("erreur"),
    );
  envois.set(cle, envoi);
}

function programmer(cle: string) {
  clearTimeout(minuteurs.get(cle));
  minuteurs.set(
    cle,
    window.setTimeout(() => envoyer(cle), PAUSE),
  );
}

export function synchroniser(personne: string, notes: Record<string, Fiche>) {
  const enAvance = ouvrir(personne, notes);
  brancher(programmer);
  enAvance.forEach(programmer);
  const toutEnvoyer = () => {
    vider();
    [...minuteurs.keys()].forEach(envoyer);
  };
  document.addEventListener("visibilitychange", () => document.hidden && toutEnvoyer());
  addEventListener("pagehide", toutEnvoyer);
}
