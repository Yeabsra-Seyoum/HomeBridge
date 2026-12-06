'use client';

import { useState } from 'react';
import Image from 'next/image';
import { X, ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';

interface PhotoMosaicProps {
  images: string[];
  title: string;
}

export function PhotoMosaic({ images, title }: PhotoMosaicProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const primary   = images[0];
  const secondary = images.slice(1, 5);

  function open(i: number) { setLightboxIndex(i); }
  function close()          { setLightboxIndex(null); }
  function prev()           { setLightboxIndex((i) => (i! - 1 + images.length) % images.length); }
  function next()           { setLightboxIndex((i) => (i! + 1) % images.length); }

  return (
    <>
      {/* ── Mosaic grid ── */}
      <div className="relative grid h-[380px] grid-cols-4 gap-1.5 overflow-hidden rounded-2xl max-[640px]:h-56 max-[640px]:grid-cols-1">
        {/* Large primary photo */}
        <div
          className="relative col-span-2 row-span-2 cursor-pointer overflow-hidden max-[640px]:col-span-1"
          onClick={() => open(0)}
        >
          {primary ? (
            <Image
              src={primary}
              alt={title}
              fill
              priority
              sizes="(max-width: 640px) 100vw, 50vw"
              className="object-cover transition-transform duration-300 hover:scale-[1.02]"
              unoptimized
            />
          ) : (
            <div className="h-full w-full bg-base-300" />
          )}
          <span className="absolute left-3 top-3 flex items-center gap-1 rounded-md border border-white/20 bg-black/40 px-2 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            <ZoomIn size={11} />
            View gallery
          </span>
        </div>

        {/* 4 small thumbnails */}
        {secondary.map((src, i) => (
          <div
            key={src}
            className="relative cursor-pointer overflow-hidden max-[640px]:hidden"
            onClick={() => open(i + 1)}
          >
            <Image
              src={src}
              alt={`${title} photo ${i + 2}`}
              fill
              sizes="25vw"
              className="object-cover transition-transform duration-300 hover:scale-[1.03]"
              unoptimized
              loading="lazy"
            />
            {i === 3 && images.length > 5 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white">
                +{images.length - 5} more
              </div>
            )}
          </div>
        ))}
      </div>

      {/* ── Lightbox ── */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[200] flex flex-col bg-black/95"
          role="dialog"
          aria-modal
          aria-label="Photo gallery"
        >
          {/* Close */}
          <div className="flex items-center justify-between px-6 py-4">
            <span className="text-sm font-medium text-white/60">
              {lightboxIndex + 1} / {images.length}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Close gallery"
              className="btn btn-ghost btn-sm rounded-full text-white"
              onKeyDown={(e) => { if (e.key === 'Escape') close(); }}
            >
              <X size={22} />
            </button>
          </div>

          {/* Main image */}
          <div className="relative min-h-0 flex-1">
            <Image
              src={images[lightboxIndex]}
              alt={`${title} photo ${lightboxIndex + 1}`}
              fill
              className="object-contain"
              unoptimized
            />
            <button
              type="button"
              onClick={prev}
              aria-label="Previous photo"
              className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next photo"
              className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white hover:bg-white/20"
            >
              <ChevronRight size={24} />
            </button>
          </div>

          {/* Thumbnails */}
          <div className="flex gap-2 overflow-x-auto px-6 py-4">
            {images.map((src, i) => (
              <button
                key={src}
                type="button"
                onClick={() => setLightboxIndex(i)}
                className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                  i === lightboxIndex ? 'border-primary' : 'border-transparent'
                }`}
              >
                <Image src={src} alt="" fill className="object-cover" unoptimized loading="lazy" />
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
