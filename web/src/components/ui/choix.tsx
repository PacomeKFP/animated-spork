import { cn } from "cn";
import { Check, ChevronDown } from "lucide-react";
import { Select } from "radix-ui";
import type { Option } from "@/lib/options";

type Props = { nom: string; valeur: string; options: Option[]; changer: (cle: string) => void; className?: string; compact?: boolean };

function Ligne({ option: { cle, nom, detail, icone } }: { option: Option }) {
  return (
    <Select.Item
      value={cle}
      className="flex min-h-10 cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-[0.9375rem] outline-none data-highlighted:bg-voile data-[state=checked]:bg-lilas-pale data-[state=checked]:text-lilas-encre"
    >
      {icone}
      <span className="min-w-0 flex-1">
        <Select.ItemText>{nom}</Select.ItemText>
        {detail && <span className="block text-[0.8125rem] leading-snug text-douce">{detail}</span>}
      </span>
      <Select.ItemIndicator>
        <Check className="size-4" />
      </Select.ItemIndicator>
    </Select.Item>
  );
}

export default function Choix({ nom, valeur, options, changer, className, compact }: Props) {
  return (
    <Select.Root value={valeur} onValueChange={changer}>
      <Select.Trigger
        aria-label={nom}
        className={cn(
          "group flex min-w-0 items-center justify-between gap-2 border bg-papier text-left transition hover:border-lilas data-[state=open]:border-lilas data-[state=open]:ring-4 data-[state=open]:ring-lilas/20",
          compact ? "h-9 rounded-full px-3.5 text-sm" : "h-11 w-full rounded-2xl px-4 text-[0.9375rem]",
          className,
        )}
      >
        <span className="truncate">
          <Select.Value />
        </span>
        <ChevronDown className="size-4 flex-none text-douce transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={8}
          collisionPadding={12}
          className="bulle max-h-(--radix-select-content-available-height) max-w-[min(26rem,calc(100vw-2rem))] min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) overflow-hidden data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-96"
        >
          <Select.Viewport className="space-y-0.5">
            {options.map((option) => (
              <Ligne key={option.cle} option={option} />
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
