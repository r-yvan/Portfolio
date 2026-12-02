"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Trash2 } from "lucide-react";
import { canOptimize } from "@/components/projects/ProjectVisual";
import { MAX_HERO_IMAGES } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { IconButton } from "./ListEditor";
import { toast } from "./toast";
import { uploadImage } from "./uploadImage";

/** Hero photo gallery: add several at once, reorder, remove. */
export function HeroImagesField({
  images,
  onChange,
  disabled,
  error,
}: {
  images: string[];
  /** Takes an updater so uploads finishing late never overwrite newer edits. */
  onChange: (update: (current: string[]) => string[]) => void;
  disabled?: boolean;
  error?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const room = MAX_HERO_IMAGES - images.length;
  const off = disabled || progress !== null;

  const add = async (list: FileList | null) => {
    const chosen = Array.from(list ?? []);
    const files = chosen.filter((f) => f.type.startsWith("image/"));
    if (!chosen.length) return;
    if (!files.length) return toast.error("Those files aren't images.");
    if (files.length > room) toast.error(`Only ${room} more photo${room === 1 ? "" : "s"} will fit (max ${MAX_HERO_IMAGES}).`);

    const batch = files.slice(0, Math.max(0, room));
    let uploaded = 0;
    for (let i = 0; i < batch.length; i++) {
      setProgress({ done: i, total: batch.length });
      try {
        const url = await uploadImage(batch[i], "hero");
        onChange((current) => [...current, url]);
        uploaded++;
      } catch (err) {
        toast.error(`${batch[i].name}: ${err instanceof Error ? err.message : "Upload failed."}`);
      }
    }
    setProgress(null);
    if (input.current) input.current.value = "";
    if (uploaded) toast.success(`${uploaded} photo${uploaded === 1 ? "" : "s"} uploaded — save to publish`);
  };

  const move = (index: number, dir: -1 | 1) =>
    onChange((current) => {
      const next = [...current];
      [next[index], next[index + dir]] = [next[index + dir], next[index]];
      return next;
    });

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="label text-muted">Photos</span>
        <span className="text-[0.65rem] tabular text-subtle">
          {images.length}/{MAX_HERO_IMAGES}
        </span>
      </div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!off) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!off) add(e.dataTransfer.files);
        }}
        className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3"
      >
        {images.map((src, i) => (
          <figure key={src} className="border border-fg/10 bg-canvas/50">
            <div className="relative aspect-[16/10] overflow-hidden">
              <Image
                src={src}
                alt={`Hero photo ${i + 1}`}
                fill
                sizes="280px"
                unoptimized={!canOptimize(src)}
                className="object-cover"
              />
            </div>
            <figcaption className="flex items-center justify-between border-t border-fg/10 pl-3">
              <span className="label tabular text-subtle">{i === 0 ? "First" : String(i + 1).padStart(2, "0")}</span>
              <span className="flex">
                <IconButton label={`Move photo ${i + 1} earlier`} disabled={off || i === 0} onClick={() => move(i, -1)}>
                  <ArrowLeft size={13} />
                </IconButton>
                <IconButton
                  label={`Move photo ${i + 1} later`}
                  disabled={off || i === images.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowRight size={13} />
                </IconButton>
                <IconButton
                  label={`Remove photo ${i + 1}`}
                  danger
                  disabled={off}
                  onClick={() => onChange((current) => current.filter((v) => v !== src))}
                >
                  <Trash2 size={13} />
                </IconButton>
              </span>
            </figcaption>
          </figure>
        ))}
        {room > 0 ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={off}
            className={cn(
              "flex min-h-32 flex-col items-center justify-center gap-2 border border-dashed p-3 text-sm transition-colors disabled:opacity-60",
              dragging ? "border-accent text-accent" : "border-fg/20 text-muted hover:border-accent hover:text-accent",
            )}
          >
            {progress ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            <span>
              {progress
                ? `Uploading ${progress.done + 1} of ${progress.total}…`
                : dragging
                  ? "Drop to upload"
                  : "Add photos"}
            </span>
          </button>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        aria-label="Hero photos"
        className="hidden"
        onChange={(e) => add(e.target.files)}
      />
      {error ? (
        <p className="mt-1.5 text-xs text-accent">{error}</p>
      ) : (
        <p className="mt-1.5 text-xs leading-relaxed text-subtle">
          {images.length ? "" : "No photos yet, so the built-in portrait is showing. "}
          Landscape photos around 2000px wide look sharpest.
        </p>
      )}
    </div>
  );
}
