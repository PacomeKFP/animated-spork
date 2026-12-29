import { AlertDialog } from "radix-ui";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type Props = {
  titre: string;
  detail: string;
  action: string;
  confirmer: () => void;
  ouverte?: boolean;
  changer?: (ouverte: boolean) => void;
  corps?: ReactNode;
  children?: ReactNode;
};

export default function Confirmation({ titre, detail, action, confirmer, ouverte, changer, corps, children }: Props) {
  return (
    <AlertDialog.Root open={ouverte} onOpenChange={changer}>
      {children && <AlertDialog.Trigger asChild>{children}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 animate-in bg-[#3b2f42]/35 backdrop-blur-[3px] fade-in-0" />
        <AlertDialog.Content className="bulle fixed top-1/2 left-1/2 w-[min(27rem,calc(100vw-2rem))] -translate-1/2 animate-in space-y-3 rounded-[1.75rem]! p-6! fade-in-0 zoom-in-96">
          <AlertDialog.Title className="font-rond text-xl font-bold">{titre}</AlertDialog.Title>
          <AlertDialog.Description className="text-douce">{detail}</AlertDialog.Description>
          {corps}
          <div className="flex flex-wrap justify-end gap-2 pt-3">
            <AlertDialog.Cancel asChild>
              <Button genre="doux">Annuler</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button onClick={confirmer}>{action}</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
