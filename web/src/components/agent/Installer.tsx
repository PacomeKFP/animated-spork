import { type ReactNode, useState } from "react";
import Copier from "@/components/Copier";
import Onglets from "@/components/ui/onglets";
import { commande } from "@/lib/agent";

const APPLIS = { claude: "Claude", code: "Claude Code", autre: "Autre agent" };
const DEMANDE = "Regarde mes offres dans Candidatures et prépare les trois plus proches de mon parcours.";

function Valeur({ nom, valeur }: { nom: string; valeur: string }) {
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-voile py-1.5 pr-1.5 pl-4">
      <span className="min-w-0 flex-1">
        <span className="block text-[0.8125rem] text-douce">{nom}</span>
        <code className="block truncate text-sm">{valeur}</code>
      </span>
      <Copier texte={valeur} nom="Copier" />
    </div>
  );
}

const Etapes = ({ children }: { children: ReactNode }) => (
  <ol className="list-decimal space-y-3 pl-5 text-[0.9375rem] marker:font-medium marker:text-argile-encre">{children}</ol>
);

function DansClaude({ adresse, cle }: { adresse: string; cle: string }) {
  return (
    <Etapes>
      <li>
        Ouvre{" "}
        <a href="https://claude.ai/customize/connectors" target="_blank" rel="noreferrer" className="font-medium text-lilas-encre underline underline-offset-4">
          les connecteurs de Claude
        </a>
        , puis « Add custom connector ».
      </li>
      <li className="space-y-2">
        <p>Colle l'adresse, puis « Continue ».</p>
        <Valeur nom="Adresse" valeur={adresse} />
      </li>
      <li className="space-y-2">
        <p>Choisis « API key », envoyée en « Authorization: Bearer », colle la clé, puis « Add ».</p>
        <Valeur nom="Clé" valeur={cle} />
      </li>
      <li className="space-y-2">
        <p>Dans une conversation, essaie :</p>
        <Valeur nom="Demande" valeur={DEMANDE} />
      </li>
    </Etapes>
  );
}

const DansClaudeCode = ({ adresse, cle }: { adresse: string; cle: string }) => (
  <Etapes>
    <li className="space-y-2">
      <p>Lance cette commande dans un terminal.</p>
      <Valeur nom="Commande" valeur={commande(adresse, cle)} />
    </li>
    <li className="space-y-2">
      <p>Ouvre Claude Code et essaie :</p>
      <Valeur nom="Demande" valeur={DEMANDE} />
    </li>
  </Etapes>
);

const DansUnAutre = ({ adresse, cle }: { adresse: string; cle: string }) => (
  <Etapes>
    <li className="space-y-2">
      <p>Donne l'une de ces deux adresses à ton agent.</p>
      <Valeur nom="MCP" valeur={adresse} />
      <Valeur nom="API" valeur={adresse.replace(/mcp$/, "outils")} />
    </li>
    <li className="space-y-2">
      <p>Chaque demande porte cet en-tête.</p>
      <Valeur nom="En-tête" valeur={`Authorization: Bearer ${cle}`} />
    </li>
  </Etapes>
);

const GUIDES = { claude: DansClaude, code: DansClaudeCode, autre: DansUnAutre };

/** La clé n'est montrée qu'ici, juste après sa création. */
export default function Installer(acces: { adresse: string; cle: string }) {
  const [appli, choisir] = useState("claude");
  const Guide = GUIDES[appli as keyof typeof GUIDES];
  return (
    <div className="space-y-4">
      <p className="rounded-2xl bg-argile-pale px-4 py-3 text-[0.9375rem] text-argile-encre">
        Cette clé s'affiche une seule fois. Elle ouvre ton espace : garde-la pour toi.
      </p>
      <Onglets nom="Application" valeur={appli} options={APPLIS} choisir={choisir} />
      <Guide {...acces} />
    </div>
  );
}
