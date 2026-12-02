"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { canOptimize } from "@/components/projects/ProjectVisual";
import { cn } from "@/lib/utils";
import portrait from "@/public/assets/me.jpg";

/**
 * Full-bleed hero background: crossfades through the photos added in the
 * admin, or shows the built-in portrait when there are none. Only the
 * previous, current and next photos are mounted, and it never advances to a
 * photo that hasn't finished loading.
 */
export function HeroPhotos({ images, interval, alt }: { images: string[]; interval: number; alt: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const [step, setStep] = useState(0);
  const loaded = useRef(new Set<string>());

  const photos = images.filter((src) => !failed.includes(src));
  const count = photos.length;
  const current = count ? step % count : 0;
  const next = count ? (current + 1) % count : 0;
  const previous = count ? (current - 1 + count) % count : 0;
  const nextSrc = photos[next];

  useEffect(() => {
    if (count < 2) return;
    const id = window.setInterval(() => {
      if (!document.hidden && loaded.current.has(nextSrc)) setStep(next);
    }, interval * 1000);
    return () => window.clearInterval(id);
  }, [count, interval, next, nextSrc]);

  if (!count) {
    return (
      <Image
        src={portrait}
        alt={alt}
        fill
        priority
        unoptimized
        className="object-cover object-[46%_45%] brightness-[1.6]"
      />
    );
  }

  return (
    <>
      {photos.map((src, i) =>
        i === current || i === next || i === previous ? (
          <Image
            key={src}
            src={src}
            alt={i === current ? alt : ""}
            aria-hidden={i !== current}
            fill
            priority={i === 0}
            loading={i === 0 ? undefined : "eager"}
            sizes="100vw"
            quality={90}
            unoptimized={!canOptimize(src)}
            onLoad={() => loaded.current.add(src)}
            onError={() => setFailed((f) => (f.includes(src) ? f : [...f, src]))}
            className={cn(
              "object-cover transition-opacity duration-[1600ms] ease-in-out",
              i === current ? "opacity-100" : "opacity-0",
            )}
          />
        ) : null,
      )}
      {/* uploaded photos can be bright, so they carry a bit more tint behind the copy */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to bottom, transparent, transparent 28%, rgb(0 0 0 / 0.5) 46%, rgb(0 0 0 / 0.6))",
        }}
      />
    </>
  );
}
