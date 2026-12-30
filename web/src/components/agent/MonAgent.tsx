import Connexion from "@/components/agent/Connexion";
import Journal from "@/components/agent/Journal";
import Questions from "@/components/agent/Questions";
import type { Profil } from "@/lib/donnees";

/** Accès donné à un agent d'IA, questions qu'il laisse et candidatures qu'il a préparées. */
export default function MonAgent({ profil, ouvrirOffre }: { profil: Profil; ouvrirOffre: (id: string) => void }) {
  const { agent, offres } = profil;
  return (
    <main className="min-h-0 min-w-0 flex-1 animate-in overflow-y-auto pb-8 duration-300 fade-in-0">
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Connexion agent={agent} />
        <div className="space-y-5">
          {agent.questions.length > 0 && <Questions questions={agent.questions} />}
          <Journal candidatures={agent.candidatures} offres={offres} ouvrirOffre={ouvrirOffre} />
        </div>
      </div>
    </main>
  );
}
