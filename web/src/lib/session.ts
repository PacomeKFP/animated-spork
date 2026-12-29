export const JETON = location.hash.slice(1);
export const lienPersonnel = (jeton: string) => `${location.origin}/#${jeton}`;

window.addEventListener("hashchange", () => location.reload());

async function expliquer(reponse: Response) {
  const corps = await reponse.json().catch(() => null);
  return typeof corps?.detail === "string" ? corps.detail : "Demande refusée : vérifie les champs remplis.";
}

export async function appeler<T = void>(chemin: string, method = "GET", contenu?: unknown): Promise<T> {
  const fichier = contenu instanceof FormData;
  const headers: Record<string, string> = { Authorization: `Bearer ${JETON}` };
  if (contenu && !fichier) headers["Content-Type"] = "application/json";
  const reponse = await fetch(chemin, { method, headers, body: fichier ? contenu : JSON.stringify(contenu) });
  if (!reponse.ok) throw new Error(await expliquer(reponse));
  return reponse.json();
}

const lecteurs = new Set<() => void>();

export function relire(lecteur: () => void) {
  lecteurs.add(lecteur);
  return () => lecteurs.delete(lecteur);
}

export const signaler = () => {
  for (const lecteur of lecteurs) lecteur();
};
