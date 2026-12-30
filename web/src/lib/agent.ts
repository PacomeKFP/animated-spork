import { appeler, signaler } from "@/lib/session";

export const creerCle = () => appeler<string>("/api/moi/agent", "POST");

export async function retirerCle() {
  await appeler("/api/moi/agent", "DELETE");
  await signaler();
}

export async function repondre(id: string, reponse: string) {
  await appeler(`/api/moi/questions/${id}`, "PUT", { reponse });
  await signaler();
}

export async function ignorer(id: string) {
  await appeler(`/api/moi/questions/${id}`, "DELETE");
  await signaler();
}

export const commande = (adresse: string, cle: string) =>
  `claude mcp add --transport http --scope user candidatures ${adresse} --header "Authorization: Bearer ${cle}"`;

export const dater = (instant: number) => new Date(instant).toLocaleDateString("fr-FR", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
