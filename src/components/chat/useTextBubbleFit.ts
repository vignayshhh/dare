'use client';

import { useLayoutEffect, useRef } from 'react';

/** Trim unused width after normal wrapping, without choosing different line breaks. */
export function useTextBubbleFit(text: string, enabled = true) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const bubble = ref.current;
    const content = bubble?.querySelector<HTMLElement>('[data-chat-text]');
    if (!enabled || !bubble || !content) return;

    let frame = 0;
    let disposed = false;
    const pixels = (value: string) => parseFloat(value) || 0;
    const fit = () => {
      if (disposed) return;
      bubble.style.removeProperty('width');
      const naturalWidth = bubble.offsetWidth;
      const naturalHeight = content.offsetHeight;
      if (!naturalWidth) return;

      const range = document.createRange();
      range.selectNodeContents(content);
      const fragments = Array.from(range.getClientRects()).filter(rect => rect.width > 0);
      if (!fragments.length) return;

      // Arrival animations scale the drawing; normalize measurements to layout pixels.
      const scale = bubble.getBoundingClientRect().width / naturalWidth || 1;
      const lines: { center: number; height: number; left: number; right: number }[] = [];
      for (const fragment of fragments) {
        const center = fragment.top + fragment.height / 2;
        const line = lines.find(item => Math.abs(item.center - center) < Math.min(item.height, fragment.height) / 2);
        if (line) {
          line.left = Math.min(line.left, fragment.left);
          line.right = Math.max(line.right, fragment.right);
        } else lines.push({ center, height: fragment.height, left: fragment.left, right: fragment.right });
      }
      const widestLine = Math.max(...lines.map(line => (line.right - line.left) / scale));
      const bubbleStyle = getComputedStyle(bubble);
      const textStyle = getComputedStyle(content);
      const inset = pixels(bubbleStyle.paddingLeft) + pixels(bubbleStyle.paddingRight)
        + pixels(bubbleStyle.borderLeftWidth) + pixels(bubbleStyle.borderRightWidth)
        + pixels(textStyle.paddingLeft) + pixels(textStyle.paddingRight);
      const fittedWidth = Math.ceil(widestLine + inset + 1);
      if (fittedWidth >= naturalWidth) return;

      bubble.style.width = `${fittedWidth}px`;
      // Keep the browser's original wrapping if rounding or font metrics differ.
      if (content.offsetHeight > naturalHeight) bubble.style.removeProperty('width');
    };
    const schedule = () => {
      if (disposed) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    fit();

    const feed = bubble.closest<HTMLElement>('.circle-chat-feed, .chat-message-feed');
    let feedWidth = feed?.clientWidth;
    const observer = new ResizeObserver(() => {
      if (feed && feed.clientWidth !== feedWidth) {
        feedWidth = feed.clientWidth;
        schedule();
      }
    });
    if (feed) observer.observe(feed);
    void document.fonts.ready.then(schedule);
    document.fonts.addEventListener('loadingdone', schedule);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', schedule);
      bubble.style.removeProperty('width');
    };
  }, [text, enabled]);

  return ref;
}
