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
  const json = reponse.headers.get("Content-Type")?.startsWith("application/json");
  return (json ? reponse.json() : reponse.blob()) as Promise<T>;
}

type Lecteur = () => void | Promise<void>;
const lecteurs = new Set<Lecteur>();

export function relire(lecteur: Lecteur) {
  lecteurs.add(lecteur);
  return () => lecteurs.delete(lecteur);
}

export const signaler = () => Promise.all([...lecteurs].map((lecteur) => lecteur()));
