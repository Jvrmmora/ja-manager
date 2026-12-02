import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { getVideoPoster } from '../../utils/videoPoster';

interface HeroPhotoProps {
  src: string;
  alt: string;
  isVideo: boolean;
  /** Título de la imagen en el CMS: se muestra como etiqueta sobre la foto */
  label?: string | undefined;
}

// Proporciones que el marco respeta sin recortar (retrato 3:4 hasta panorámica)
const MIN_RATIO = 0.75;
const MAX_RATIO = 2.4;
const MAX_HEIGHT_PX = 620;

const clampRatio = (width: number, height: number) =>
  width && height
    ? Math.min(Math.max(width / height, MIN_RATIO), MAX_RATIO)
    : 4 / 3;

const chip =
  'absolute z-10 inline-flex h-9 sm:h-10 items-center gap-2 whitespace-nowrap rounded-full border bg-ink-950/85 px-3.5 sm:px-4 text-xs sm:text-[13px] font-semibold text-white backdrop-blur-sm motion-safe:animate-float';

/** Foto de la portada completa, en un marco de fuego; al tocarla se amplía. */
export default function HeroPhoto({ src, alt, isVideo, label }: HeroPhotoProps) {
  const [ratio, setRatio] = useState(4 / 3);
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', onKey);
      previous?.focus();
    };
  }, [open, close]);

  const media = isVideo ? (
    <video
      key={src}
      poster={getVideoPoster(src)}
      className="h-full w-full object-cover"
      autoPlay
      muted
      loop
      playsInline
      preload="metadata"
      aria-hidden="true"
      onLoadedMetadata={e =>
        setRatio(clampRatio(e.currentTarget.videoWidth, e.currentTarget.videoHeight))
      }
    >
      <source src={src} />
    </video>
  ) : (
    <img
      src={src}
      alt={alt}
      className="h-full w-full object-cover"
      onLoad={e =>
        setRatio(clampRatio(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight))
      }
    />
  );

  return (
    <div
      className="relative mx-auto w-full motion-safe:animate-hero-tilt"
      style={{ maxWidth: `${Math.round(ratio * MAX_HEIGHT_PX)}px` }}
    >
      <div className="pointer-events-none absolute -inset-3 rounded-[40px] bg-[linear-gradient(90deg,#F9A23B,#F26A2E,#DC3340,#8A1C45)] opacity-50 blur-2xl motion-safe:animate-hero-glow" />

      {/* Borde de fuego en movimiento */}
      <div className="relative rounded-[20px] sm:rounded-[28px] bg-[linear-gradient(90deg,#F9A23B,#DC3340,#8A1C45,#DC3340,#F9A23B)] bg-[length:300%_100%] p-[3px] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)] motion-safe:animate-hero-flow">
        <div
          className="relative w-full overflow-hidden rounded-[17px] sm:rounded-[25px] bg-ink-900"
          style={{ aspectRatio: ratio }}
        >
          {media}
          <span className="pointer-events-none absolute inset-y-0 left-0 w-[18%] -translate-x-[160%] -skew-x-[18deg] bg-[linear-gradient(90deg,transparent,rgba(255,240,215,.28),transparent)] motion-safe:animate-hero-shine" />
          {!isVideo && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="absolute inset-0 cursor-zoom-in rounded-[inherit] focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-brand-amber"
              aria-label="Ver foto completa"
            />
          )}
        </div>
      </div>

      {label && (
        <span
          className={`${chip} max-w-[90%] border-brand-amber/60 -bottom-4 left-1/2 -ml-[45%] w-[90%] justify-center sm:bottom-auto sm:-top-4 sm:left-8 sm:ml-0 sm:w-auto`}
        >
          <svg className="h-4 w-4 flex-shrink-0 text-brand-amber" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 4h12v5a6 6 0 0 1-12 0zM6 6H3a3 3 0 0 0 3 5M18 6h3a3 3 0 0 1-3 5M12 15v5M8 21h8" />
          </svg>
          <span className="truncate">{label}</span>
        </span>
      )}
      {/* En móvil solo cabe una etiqueta: manda el título de la foto */}
      <span
        className={`${chip} border-white/15 -bottom-4 right-5 ${label ? '!hidden sm:!inline-flex' : ''}`}
      >
        <span className="font-display text-lg text-brand-amber">3</span>
        reuniones semanales
      </span>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-3 bg-black/95 p-3 sm:p-10"
            onClick={close}
            role="dialog"
            aria-modal="true"
            aria-label={label || alt}
          >
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Cerrar foto"
              className="absolute right-4 top-4 flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-white hover:border-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-amber"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
            <img
              src={src}
              alt={alt}
              className="max-h-[82dvh] max-w-full rounded-2xl object-contain"
              onClick={e => e.stopPropagation()}
            />
            {label && <p className="m-0 text-center text-sm text-white/70">{label}</p>}
          </div>,
          document.body
        )}
    </div>
  );
}
