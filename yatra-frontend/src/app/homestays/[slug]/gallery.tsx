"use client";

import Image from "next/image";
import { useState } from "react";
import type { HomestayImage } from "@/lib/types";

export function Gallery({ images, title }: { images: HomestayImage[]; title: string }) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return (
      <div className="flex aspect-[16/9] items-center justify-center rounded-xl bg-stone-200 text-stone-500">
        No photos yet
      </div>
    );
  }

  const current = images[active] ?? images[0];

  return (
    <div>
      <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-stone-200">
        <Image
          src={current.image}
          alt={current.caption || title}
          fill
          priority
          sizes="(min-width: 1024px) 66vw, 100vw"
          className="object-cover"
        />
        {current.caption && (
          <p className="absolute inset-x-0 bottom-0 bg-black/50 px-4 py-2 text-sm text-white">
            {current.caption}
          </p>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((img, i) => (
            <button
              key={img.id}
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === active}
              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg ${
                i === active ? "ring-2 ring-emerald-600" : "opacity-70 hover:opacity-100"
              }`}
            >
              <Image src={img.image} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}