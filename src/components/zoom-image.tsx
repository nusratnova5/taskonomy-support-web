"use client";

import { X } from "lucide-react";
import { useRef, type ImgHTMLAttributes } from "react";

/**
 * A picture in a guide. Select it to see it as large as the window allows; Escape, the close button or a click outside puts it back.
 * Without script it is just the picture.
 */
export function ZoomImage({ alt, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        aria-label={`Enlarge picture: ${alt || "screenshot"}`}
        onClick={() => dialog.current?.showModal()}
        className="block max-w-full cursor-zoom-in rounded-field focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt={alt ?? ""} loading="lazy" decoding="async" {...props} />
      </button>
      <dialog
        ref={dialog}
        aria-label={alt || "Screenshot"}
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
        className="panel m-auto max-h-none max-w-none overflow-visible bg-transparent p-0 text-foreground backdrop:bg-black/70"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
          className="absolute top-2 right-2 flex rounded-control bg-surface p-2 text-foreground shadow-float hover:bg-tint"
        >
          <X aria-hidden className="size-5" />
        </button>
        {/* On a phone the picture keeps a readable width and can be moved sideways; on a larger screen it fits the window. */}
        <div className="max-h-[90dvh] max-w-[94vw] overflow-auto rounded-field border border-border bg-surface">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img alt="" src={props.src} style={{ maxWidth: "calc(min(94vw, 1500px) - 2px)", maxHeight: "calc(90dvh - 2px)", width: "auto", height: "auto" }} className="block min-w-[56rem] border-0 sm:min-w-0" />
        </div>
      </dialog>
    </>
  );
}
