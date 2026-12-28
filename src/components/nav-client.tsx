'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

// Converts internal same-page navigations (<a href="/?..."> and GET forms)
// into client-side router.push — no full reload, scroll positions preserved.
export function NavInterceptor() {
  const router = useRouter();
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest('a');
      if (!a || a.target || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = a.getAttribute('href') ?? '';
      if (href === '/' || href.startsWith('/?')) {
        e.preventDefault();
        router.push(href);
      }
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (form.method !== 'get') return;
      e.preventDefault();
      const usp = new URLSearchParams();
      for (const [k, v] of new FormData(form).entries()) {
        if (typeof v === 'string' && v !== '') usp.set(k, v);
      }
      const url = new URL(form.action || '/', location.origin);
      router.push(`${url.pathname}?${usp.toString()}`);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('submit', onSubmit);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('submit', onSubmit);
    };
  }, [router]);
  return null;
}

// Keeps the active quick-tab scrolled into view after navigation.
export function TabsScroller() {
  const sp = useSearchParams();
  useEffect(() => {
    document
      .querySelector('.qtabs .qtab.on')
      ?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }, [sp]);
  return null;
}
