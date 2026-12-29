import { Tooltip } from "radix-ui";
import type { ReactNode } from "react";

type Props = { nom: string; cote?: "top" | "right"; children: ReactNode };

export default function Infobulle({ nom, cote = "top", children }: Props) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side={cote} sideOffset={6} className="z-70 rounded-full bg-encre px-3 py-1.5 text-[0.8125rem] text-papier shadow-haute">
          {nom}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
