"use client";

import type { LessonSceneId } from "@/lib/lesson-images";

export type { LessonSceneId };

const LANDSCAPE_FULL_BLEED = new Set<LessonSceneId>([
  "mosque-exterior",
  "quiet-quran-mosque",
]);

export function LessonIllustration({
  scene,
  alt,
  className = "",
}: {
  scene: LessonSceneId;
  alt: string;
  className?: string;
}) {
  const fullBleed = LANDSCAPE_FULL_BLEED.has(scene);

  return (
    <div
      className={`overflow-hidden bg-[#f6f1e7] flex items-center justify-center ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/api/scene-image/${scene}`}
        alt={alt}
        loading="eager"
        decoding="async"
        className={`w-full ${
          fullBleed
            ? "h-full max-h-80 object-cover"
            : "h-64 sm:h-72 object-contain"
        }`}
      />
    </div>
  );
}
