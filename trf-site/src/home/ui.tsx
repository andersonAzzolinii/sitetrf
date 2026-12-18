import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { Copy } from './content';

export function Arrow({ angle = 0 }: { angle?: number }) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none"
    stroke="currentColor" strokeWidth="1.65" style={{ transform: 'rotate(' + angle + 'deg)' }}>
    <path d="M3 12h17m-7-7 7 7-7 7" />
  </svg>;
}

export const number = (i: number) => String(i + 1).padStart(2, '0');
export const media = (name: string, width = 960) => '/assets/media/' + name + '-' + width + '.webp';

export function Photo({ name, alt = '', hero = false, prepare = false, sizes = '100vw' }:
  { name: string; alt?: string; hero?: boolean; prepare?: boolean; sizes?: string }) {
  return <img src={media(name)} alt={alt} loading={hero || prepare ? 'eager' : 'lazy'}
    fetchPriority={hero ? 'high' : prepare ? 'low' : 'auto'} decoding={prepare ? 'auto' : 'async'}
    srcSet={media(name) + ' 960w, ' + media(name, 1920) + ' 1920w'} sizes={sizes} />;
}

export function Heading({ label, title }: { label: string; title: string }) {
  return <div className="hm-heading"><div className="hm-label">{label}</div>
    <h2>{title.split('|').map(line => <span key={line}>{line}</span>)}</h2></div>;
}

export function Pager({ data, index, count, change, name }: {
  data: Copy; index: number; count: number; change: (i: number) => void; name: string;
}) {
  return <div className="hm-pager" role="group" aria-label={name}>
    <span className="hm-count">{number(index)} <i style={{ backgroundSize: (index + 1) * 100 / count + '% 100%' }} /> {number(count - 1)}</span>
    {[-1, 1].map(dir => <button key={dir} className="hm-round" onClick={() => change((index + dir + count) % count)}
      aria-label={(dir < 0 ? data.t('Previous', 'Anterior', 'Anterior') : data.t('Next', 'Próximo', 'Siguiente')) + ' · ' + name}>
      <Arrow angle={dir < 0 ? 180 : 0} /></button>)}
  </div>;
}

export function smooth(value: number, from: number, to: number) {
  const x = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return x * x * (3 - 2 * x);
}

// Measure only while near the viewport. Scrolling stays native, including when reversing.
export function useTravel(ref: RefObject<HTMLElement | null>, enabled: boolean, update: (fraction: number) => void, damp = true) {
  const callback = useRef(update);
  const snap = useRef(true);
  useEffect(() => { callback.current = update; });
  useEffect(() => {
    const node = ref.current;
    if (!node || !enabled) return;
    let frame = 0;
    let current = 0;
    let previous = 0;
    snap.current = true;
    const draw = (time: number) => {
      frame = 0;
      const { top, height } = node.getBoundingClientRect();
      const target = Math.max(0, Math.min(1, -top / Math.max(1, height - innerHeight)));
      // Smooth small wheel steps without delaying anchors, direct selections or large jumps.
      const delta = target - current;
      if (damp && !snap.current && Math.abs(delta) > .0003 && Math.abs(delta) < .35) {
        current += delta * (1 - Math.exp(-Math.min(time - previous, 32) / 66));
        request();
      } else current = target;
      previous = time;
      snap.current = false;
      callback.current(current);
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) window.addEventListener('scroll', request, { passive: true });
      else window.removeEventListener('scroll', request);
      request();
    }, {rootMargin: '200px 0px'});
    request();
    observer.observe(node);
    window.addEventListener('resize', request);
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', request);
      window.removeEventListener('resize', request);
      cancelAnimationFrame(frame);
    };
  }, [enabled, ref, damp]);
  return useCallback((index: number, count: number) => {
    snap.current = true;
    if (enabled) goToStage(ref.current, index, count);
  }, [enabled, ref]);
}

export function useDesktopMotion() {
  const [enabled, set] = useState(false);
  useEffect(() => {
    const query = matchMedia('(min-width: 1024px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)');
    const sync = () => set(query.matches);
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);
  return enabled;
}

function goToStage(node: HTMLElement | null, i: number, count: number) {
  if (!node) return;
  const rect = node.getBoundingClientRect();
  window.scrollTo({ top: scrollY + rect.top + (rect.height - innerHeight) * i / (count - 1), behavior: 'instant' });
}
