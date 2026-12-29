import { cn } from "cn";
import { Dialog } from "radix-ui";
import { useState } from "react";
import Apparence from "@/components/editeur/Apparence";
import Bandeau from "@/components/editeur/Bandeau";
import Page from "@/components/editeur/Page";
import Rubriques from "@/components/editeur/Rubriques";
import Onglets from "@/components/ui/onglets";
import type { Edition } from "@/lib/edition";

const VUES = { contenu: "Rubriques", apparence: "Thème" };

export default function Editeur({ edition, entreprise }: { edition: Edition; entreprise: string }) {
  const [vue, choisir] = useState("contenu");
  const [ouverte, ouvrir] = useState("");
  const [panneau, deplier] = useState(false);
  return (
    <Dialog.Content
      aria-describedby={undefined}
      onOpenAutoFocus={(evenement) => evenement.preventDefault()}
      className="fixed inset-0 z-40 flex animate-in flex-col gap-3 bg-[inherit] bg-fond p-3 outline-none fade-in-0 lg:gap-4 lg:p-4"
      style={{
        background:
          "radial-gradient(60rem 40rem at 100% 0, var(--brume), transparent 70%), radial-gradient(50rem 40rem at 0 100%, var(--aube), transparent 70%), var(--fond)",
      }}
    >
      <Bandeau edition={edition} entreprise={entreprise} panneau={panneau} deplier={() => deplier(!panneau)} />
      <div className="flex min-h-0 flex-1 gap-4 lg:grid lg:grid-cols-[minmax(23rem,28rem)_1fr]">
        <div className={cn("carte flex min-h-0 flex-1 flex-col overflow-hidden", !panneau && "max-lg:hidden")}>
          <Onglets nom="Panneau" valeur={vue} options={VUES} choisir={choisir} className="mx-5 mt-5 flex-none" />
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {vue === "apparence" ? <Apparence edition={edition} /> : <Rubriques edition={edition} ouverte={ouverte} ouvrir={ouvrir} />}
          </div>
        </div>
        <section aria-label="Page du CV, modifiable" className={cn("min-h-0 flex-1 overflow-auto rounded-[1.75rem] pt-6 pb-10", panneau && "max-lg:hidden")}>
          <Page edition={edition} suivre={ouvrir} />
        </section>
      </div>
    </Dialog.Content>
  );
}
