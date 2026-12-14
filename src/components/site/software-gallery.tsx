// Screenshot gallery for a software page: large preview, thumbnails and a full-screen viewer.

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { useBi } from "@/lib/bi";
import { cn } from "@/lib/utils";

export function SoftwareGallery({ images, name }: { images: string[]; name: string }) {
  const { tr } = useBi();
  const [i, setI] = useState(0);
  const [open, setOpen] = useState(false);
  const n = images.length;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  return (
    <div className="mt-5">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="block w-full overflow-hidden rounded-2xl border border-border bg-muted"
        aria-label={tr("Open screenshot full screen", "স্ক্রিনশট বড় করে দেখুন")}
      >
        <img src={images[i]} alt={`${name} screenshot ${i + 1}`} loading="lazy" className="mx-auto max-h-[28rem] w-full object-contain" />
      </button>
      {n > 1 && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((src, k) => (
            <li key={src + k} className="shrink-0">
              <button
                type="button"
                onClick={() => setI(k)}
                aria-label={`${tr("Screenshot", "স্ক্রিনশট")} ${k + 1}`}
                aria-current={k === i}
                className={cn("h-16 w-24 overflow-hidden rounded-lg border-2 bg-muted", k === i ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}
              >
                <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[96vw] gap-3 p-3 sm:max-w-5xl">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <div className="relative">
            <img src={images[i]} alt={`${name} screenshot ${i + 1}`} className="mx-auto max-h-[80vh] w-full object-contain" />
            {n > 1 && (
              <>
                <button type="button" onClick={() => go(-1)} aria-label={tr("Previous", "আগেরটি")} className="absolute left-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 shadow"><ChevronLeft className="h-5 w-5" /></button>
                <button type="button" onClick={() => go(1)} aria-label={tr("Next", "পরেরটি")} className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-background/90 shadow"><ChevronRight className="h-5 w-5" /></button>
              </>
            )}
          </div>
          <p className="text-center text-xs text-muted-foreground">{i + 1} / {n}</p>
        </DialogContent>
      </Dialog>
    </div>
  );
}
