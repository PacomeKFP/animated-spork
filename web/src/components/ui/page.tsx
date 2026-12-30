import type { ReactNode } from "react";

/** Contenu qui défile seul, à côté du menu. */
export default function Page({ children }: { children: ReactNode }) {
  return <main className="relative min-h-0 min-w-0 flex-1 animate-in overflow-y-auto pb-8 duration-300 fade-in-0">{children}</main>;
}
