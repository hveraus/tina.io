'use client';

import { MoonStar, Sun } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { ICON_BUTTON } from '@/component/styles/buttons';
import { DECOR } from '@/component/styles/typography';

const useNightSky = () => useSearchParams().get('theme') === 'dark';
const glyph =
  'absolute motion-safe:transition-[opacity,rotate,scale] motion-safe:duration-500';

/** Keep the experiment in the URL so a reviewer can share either version. */
const togglePreview = () => {
  const url = new URL(window.location.href);
  if (url.searchParams.get('theme') === 'dark') {
    url.searchParams.delete('theme');
  } else {
    url.searchParams.set('theme', 'dark');
  }
  window.history.replaceState(null, '', url);
};

export const HomeThemeButton = () => {
  const dark = useNightSky();
  const action = dark ? 'Switch to light mode' : 'Switch to dark mode';
  return (
    <button
      type="button"
      aria-label={action}
      title={action}
      className={`${ICON_BUTTON} relative`}
      onClick={togglePreview}
    >
      <MoonStar
        aria-hidden="true"
        className={`${glyph} ${dark ? 'rotate-45 scale-50 opacity-0' : ''}`}
      />
      <Sun
        aria-hidden="true"
        className={`${glyph} ${dark ? '' : '-rotate-90 scale-50 opacity-0'}`}
      />
    </button>
  );
};

/** One backdrop for both navigation layouts, independent of the guide preference. */
export const HomeSky = () => {
  const dark = useNightSky();
  const sky = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains('dark') === dark) {
      return;
    }
    // Follow the actual daylight, even if the visitor reverses midway. With
    // reduced motion or a shared link the sky is already at its endpoint.
    const daylight = getComputedStyle(sky.current, '::after');
    let frame = 0;
    const updateInk = () => {
      const afterDusk = Number(daylight.opacity) < 0.5;
      if (afterDusk === dark || daylight.content === 'none') {
        root.classList.toggle('dark', dark);
      } else {
        frame = requestAnimationFrame(updateInk);
      }
    };
    updateInk();
    return () => cancelAnimationFrame(frame);
  }, [dark]);

  useLayoutEffect(
    () => () => {
      document.documentElement.classList.remove('dark');
    },
    [],
  );

  return (
    <div
      ref={sky}
      aria-hidden="true"
      className={DECOR.homeSky}
      data-night={dark}
    >
      <div data-stars="" className="absolute inset-0">
        <Glint className="left-0 size-2 xl:left-6 xl:size-3 2xl:left-1/12" />
        <Glint className="hidden left-1/4 size-2 xl:block" />
        <Glint className="hidden left-1/2 size-5 md:block" />
        <Glint className="hidden left-7/12 size-2 md:block" />
        <Glint className="hidden left-5/6 size-3 md:block" />
        <Glint className="right-5 size-2 md:left-11/12" />
      </div>
    </div>
  );
};

/** Four tapered rays, with a small halo of scattered light. */
const Glint = ({ className }: { className: string }) => (
  <svg
    aria-hidden="true"
    viewBox="-10 -10 20 20"
    className={`absolute top-3/4 fill-current ${className}`}
  >
    <circle r="8" opacity=".08" />
    <path d="M0-10 Q1-1 8 0 Q1 1 0 10 Q-1 1-8 0 Q-1-1 0-10Z" />
  </svg>
);
