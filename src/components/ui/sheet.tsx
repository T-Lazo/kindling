"use client";

import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { buttonStyle } from "./button";

/** A panel over the page. Slides up from the bottom on phones, sits in the middle on larger screens. */
export function Sheet({
  title,
  trigger,
  open,
  onOpenChange,
  wide,
  children,
}: {
  title: string;
  trigger?: ReactElement;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <Dialog.Trigger render={trigger} />}
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-night/80 transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0" />
        <Dialog.Popup
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 max-h-[88svh] overflow-y-auto rounded-t-panel border border-line bg-pine p-5 pb-8 shadow-lifted outline-none",
            "transition-[opacity,transform] duration-300 ease-settle data-[ending-style]:translate-y-6 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-6 data-[starting-style]:opacity-0",
            "sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-[min(92vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-panel sm:pb-5",
            "sm:data-[ending-style]:-translate-y-[calc(50%-12px)] sm:data-[starting-style]:-translate-y-[calc(50%-12px)]",
            wide && "sm:w-[min(92vw,960px)]",
          )}
        >
          <div className="mb-4 flex items-center justify-between gap-4">
            <Dialog.Title className="text-[20px] leading-7 font-medium">{title}</Dialog.Title>
            <Dialog.Close aria-label="Close" className={cn(buttonStyle({ look: "quiet", size: "icon" }), "-mr-2")}>
              <X size={18} strokeWidth={1.5} />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
