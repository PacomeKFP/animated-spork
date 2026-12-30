import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { type Formulaires as Comptes, useAction } from "@/lib/admin";
import { denombrer } from "@/lib/nombre";
import { appeler } from "@/lib/session";
import { telecharger } from "@/lib/telecharger";

/** Pages de candidature décrites par les agents, à télécharger pour entraîner un petit modèle. */
export default function Formulaires({ comptes: { sites, pages, champs } }: { comptes: Comptes }) {
  const { occupe, message, lancer } = useAction();
  const exporter = () =>
    lancer(async () => {
      telecharger(await appeler<Blob>("/api/admin/formulaires"), "formulaires.jsonl");
      return "";
    });
  return (
    <section className="carte flex flex-wrap items-center gap-5 p-6">
      <div className="flex-1 basis-72">
        <h3 className="font-rond text-xl font-bold">Formulaires de candidature</h3>
        <p className="mt-0.5 text-sm text-douce text-pretty">
          {pages
            ? `${denombrer(pages, "page")} sur ${denombrer(sites, "site")}, avec leurs champs (${champs}) mais sans les réponses des personnes`
            : "Ils seront décrits ici, sans les réponses, quand un agent aidera quelqu'un à postuler."}
        </p>
        {message && <p className="text-sm text-argile-encre">{message}</p>}
      </div>
      <Button genre="doux" disabled={occupe || !pages} onClick={exporter}>
        <Download /> Télécharger
      </Button>
    </section>
  );
}
