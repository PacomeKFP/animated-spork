import { cn } from "cn";
import { Slider, Switch, Tooltip } from "radix-ui";
import { type ComponentProps, type ReactNode, useId } from "react";
import { Button } from "@/components/ui/button";
import Selecteur from "@/components/ui/choix";
import type { Option } from "@/lib/options";

const CADRE =
  "w-full rounded-2xl border bg-papier px-4 text-[0.9375rem] outline-none transition placeholder:text-douce/70 hover:border-lilas focus:border-lilas focus:ring-4 focus:ring-lilas/20";

type PropsLibelle = { nom: string; aide?: string; pour?: string; children: ReactNode };

function Libelle({ nom, aide, pour, children }: PropsLibelle) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={pour} className="block px-1 text-sm font-medium">
        {nom}
      </label>
      {children}
      {aide && <p className="px-1 text-[0.8125rem] leading-snug text-douce">{aide}</p>}
    </div>
  );
}

type PropsChamp = { nom: string; valeur: string; changer: (valeur: string) => void; aide?: string; invite?: string; type?: "text" | "password" };

export function Champ({ nom, valeur, changer, aide, invite, type = "text" }: PropsChamp) {
  const id = useId();
  const commun = { id, type, value: valeur, placeholder: invite, autoComplete: "off" };
  return (
    <Libelle nom={nom} aide={aide} pour={id}>
      <input {...commun} onChange={({ target }) => changer(target.value)} className={cn(CADRE, "h-11")} />
    </Libelle>
  );
}

export function Texte({ nom, valeur, changer, aide, invite }: Omit<PropsChamp, "type">) {
  const id = useId();
  return (
    <Libelle nom={nom} aide={aide} pour={id}>
      <textarea
        id={id}
        value={valeur}
        rows={2}
        spellCheck
        placeholder={invite}
        onChange={({ target }) => changer(target.value)}
        className={cn(CADRE, "field-sizing-content max-h-80 resize-none py-2.5 leading-relaxed")}
      />
    </Libelle>
  );
}

export function Choix({ nom, aide, ...reste }: { nom: string; aide?: string; valeur: string; options: Option[]; changer: (cle: string) => void }) {
  return (
    <Libelle nom={nom} aide={aide}>
      <Selecteur nom={nom} {...reste} />
    </Libelle>
  );
}

type PropsCurseur = { nom: string; valeur: number; min: number; max: number; changer: (valeur: number) => void };

export function Curseur({ nom, valeur, min, max, changer }: PropsCurseur) {
  return (
    <div className="space-y-2 px-1">
      <p className="flex justify-between text-sm">
        <span className="font-medium">{nom}</span> <span className="text-douce tabular-nums">{Math.round(valeur * 100)} %</span>
      </p>
      <Slider.Root
        value={[valeur]}
        min={min}
        max={max}
        step={0.02}
        onValueChange={([nouvelle]) => changer(nouvelle)}
        className="relative flex h-6 touch-none items-center"
      >
        <Slider.Track className="relative h-1.5 flex-1 rounded-full bg-voile ring-1 ring-trait ring-inset">
          <Slider.Range className="absolute h-full rounded-full bg-lilas" />
        </Slider.Track>
        <Slider.Thumb aria-label={nom} className="block size-5 rounded-full border-2 border-lilas bg-papier shadow-douce outline-none focus-visible:ring-4 ring-lilas/25" />
      </Slider.Root>
    </div>
  );
}

export function Bascule({ nom, actif, changer }: { nom: ReactNode; actif: boolean; changer: (actif: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 px-1 text-[0.9375rem]">
      {nom}
      <Switch.Root checked={actif} onCheckedChange={changer} className="h-6 w-10 flex-none rounded-full bg-trait p-0.5 transition-colors data-[state=checked]:bg-mousse">
        <Switch.Thumb className="block size-5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-4" />
      </Switch.Root>
    </label>
  );
}

export function Outil({ nom, className, ...reste }: ComponentProps<typeof Button> & { nom: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <Button genre="nu" taille="rond" aria-label={nom} className={className} {...reste} />
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} className="z-70 rounded-full bg-encre px-3 py-1.5 text-[0.8125rem] text-papier shadow-haute">
          {nom}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
