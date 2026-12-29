import { cn } from "cn";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";

const STYLES = {
  plein: "bg-prune text-sur-prune shadow-[inset_0_1px_0_#ffffff2e,0_10px_22px_-12px_var(--prune)] hover:brightness-110",
  doux: "bg-papier text-encre shadow-douce ring-1 ring-trait hover:bg-voile",
  pale: "bg-lilas-pale text-lilas-encre hover:brightness-97",
  nu: "text-douce hover:bg-voile hover:text-encre",
  danger: "bg-argile-pale text-argile-encre hover:brightness-97",
};
const TAILLES = { grand: "h-11 px-5 text-[0.9375rem]", moyen: "h-9 px-3.5 text-sm", rond: "size-9 p-0" };

type Props = ComponentProps<"button"> & { genre?: keyof typeof STYLES; taille?: keyof typeof TAILLES; asChild?: boolean };

export function Button({ className, genre = "plein", taille = "grand", asChild, ...reste }: Props) {
  const Balise = asChild ? Slot.Root : "button";
  return (
    <Balise
      type={asChild ? undefined : "button"}
      className={cn(
        "inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition duration-150 select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
        STYLES[genre],
        TAILLES[taille],
        className,
      )}
      {...reste}
    />
  );
}
