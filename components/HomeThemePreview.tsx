'use client';

import { MoonStar, Sun } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLayoutEffect, useRef } from 'react';
import { ICON_BUTTON } from '@/component/styles/buttons';
import { DECOR } from '@/component/styles/typography';

const useHomeTheme = () => {
  const params = useSearchParams();
  return {
    dark: params.get('theme') === 'dark',
    // Embedded preview browsers can request reduced motion for every page.
    previewMotion:
      process.env.NODE_ENV === 'development' &&
      params.get('previewMotion') === '1',
  };
};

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
  const { dark } = useHomeTheme();
  const action = dark ? 'Switch to light mode' : 'Switch to dark mode';
  const Icon = dark ? Sun : MoonStar;
  return (
    <button
      type="button"
      aria-label={action}
      title={action}
      className={ICON_BUTTON}
      onClick={togglePreview}
    >
      <Icon aria-hidden="true" />
    </button>
  );
};

/** One backdrop for both navigation layouts, independent of the guide preference. */
export const HomeSky = () => {
  const { dark, previewMotion } = useHomeTheme();
  const sky = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains('dark') === dark) {
      return;
    }
    // Switch text contrast halfway through the fade, even on a quick reversal.
    const daylight = getComputedStyle(sky.current, '::after');
    let frame = 0;
    const updateInk = () => {
      const nightVisible = Number(daylight.opacity) < 0.5;
      if (nightVisible === dark || daylight.content === 'none') {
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
      data-preview-motion={previewMotion || undefined}
    />
  );
};
