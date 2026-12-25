"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Button } from "./ui/button";

/** Fills a phone screen; a centred panel on anything wider. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-background text-foreground backdrop:bg-foreground/50 sm:m-auto sm:h-fit sm:max-h-[92dvh] sm:max-w-md sm:rounded-xl"
    >
      <div className="px-5 pt-[calc(env(safe-area-inset-top)+0.75rem)] pb-[calc(env(safe-area-inset-bottom)+1.25rem)]">
        <div className="mb-4 flex items-center justify-between">
          <h2 id={titleId} className="text-xl font-semibold">
            {title}
          </h2>
          <Button
            variant="ghost"
            aria-label="Close"
            className="-mr-3 w-11 px-0"
            onClick={onClose}
          >
            <X className="size-5" />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
