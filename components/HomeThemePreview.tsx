'use client';

import { useSearchParams } from 'next/navigation';
import { useLayoutEffect } from 'react';
import { type Theme, ThemeSwitcher } from './ui/ThemeSwitcher';

/** Keep the experiment in the URL so a reviewer can share either version. */
const choosePreview = (theme: Theme) => {
  const url = new URL(window.location.href);
  if (theme === 'dark') {
    url.searchParams.set('theme', 'dark');
  } else {
    url.searchParams.delete('theme');
  }
  window.history.replaceState(null, '', url);
};

export const HomeThemePreview = () => {
  const params = useSearchParams();
  const dark = params.get('theme') === 'dark';

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    return () => root.classList.remove('dark');
  }, [dark]);

  return (
    <ThemeSwitcher value={dark ? 'dark' : 'light'} onChange={choosePreview} />
  );
};
