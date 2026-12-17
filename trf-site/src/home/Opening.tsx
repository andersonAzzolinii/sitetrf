import { useEffect, useRef, useState } from 'react';
import { fitWord } from '../lib/gripWord';
import type { Copy, Language } from './content';
import { Arrow, Pager, Photo, smooth, useDesktopMotion, useTravel } from './ui';

export function Brand() {
  return <a href="#top" className="hm-brand"><img width="870" height="158" src="/assets/trf-logo-header.svg" alt="Torfresma · TRF Industrial Automation" /></a>;
}

export function Navigation({ data, lang, choose }: { data: Copy; lang: Language; choose: (l: Language) => void }) {
  const { t } = data;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const update = () => header.current?.classList.toggle('hm-scrolled', scrollY > 40);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  const links = { solutions: data.solutions, industries: data.industries, technology: data.technology, company: data.company, projects: data.projects };
  return <header ref={header} className={'hm-nav' + (open ? ' hm-open' : '')}
    onKeyDown={e => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus(); } }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    onClick={e => { if ((e.target as Element).closest('a')) setOpen(false); }}>
    <div className="hm-wrap">
      <Brand />
      <button ref={toggle} className="hm-menu" aria-label="Menu" aria-expanded={open}
        aria-controls="hm-links" onClick={() => setOpen(!open)}><i/><i/></button>
      <nav id="hm-links" aria-label={t('Main', 'Principal', 'Principal')}>
        {Object.entries(links).map(([id, title]) => <a key={id} href={'#' + id}>{title}</a>)}
        <a className="hm-mobile" href="#contact">{data.contact} <Arrow angle={-45}/></a>
      </nav>
      <div className="hm-actions">
        <label className="hm-language">
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>
          </svg>
          {lang.toUpperCase()} <svg aria-hidden="true" width="10" height="6" viewBox="0 0 10 6"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg>
          <select aria-label={t('Language', 'Idioma', 'Idioma')} value={lang} onChange={e => choose(e.target.value as Language)}>
            <option value="en">English</option><option value="pt">Português</option><option value="es">Español</option>
          </select>
        </label>
        <a className="hm-btn hm-outlined" href="#contact">{data.contact} <Arrow angle={-45} /></a>
      </div>
    </div>
  </header>;
}

type ArmControl = {
  progress: number;
  move?: () => void;
};

function Arm({ control, label }: { control: ArmControl; label: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [revision, reload] = useState(0);
  useEffect(() => {
    const node = canvas.current!;
    const host = node.parentElement!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const pinned = matchMedia('(min-width: 1024px) and (min-height: 650px)');
    const rect = host.getBoundingClientRect();
    let active = rect.bottom > 0 && rect.top < innerHeight;
    let started = false;
    let frame = 0;
    let draw: Awaited<ReturnType<typeof import('../lib/heroRobot').createRobot>> | undefined;
    const panel = host.parentElement!.querySelector<HTMLElement>('.hm-feature')!;
    const caption = panel.firstElementChild as HTMLElement;
    const word = caption.querySelector<HTMLElement>('.hm-carried')!;
    const fit = fitWord(word);
    const stage = host.parentElement!;
    const lifetime = new AbortController();
    const { signal } = lifetime;
    const fallback = () => {
      panel.style.removeProperty('clip-path');
      stage.classList.remove('hm-grip');
      host.classList.remove('hm-live');
      draw = undefined;
      lifetime.abort();
    };

    function paint() {
      frame = 0;
      if (!active || !draw || document.hidden || signal.aborted) return;
      const f = reduce.matches ? 0 : pinned.matches ? control.progress
        : .46 * smooth(window.scrollY / innerHeight, 0, .55);
      try {
        const tip = draw(f, word.textContent || '');
        host.classList.add('hm-live');
        if (!tip) return;
        stage.classList.add('hm-grip');
        stage.style.setProperty('--base-slide', String(smooth(f, 0, .34)));
        stage.style.setProperty('--word-set', String(smooth(f, .79, .92)));
        stage.style.setProperty('--word-visible', String(smooth(f, .26, .34)));
        const box = node.getBoundingClientRect();
        const origin = panel.getBoundingClientRect();
        const indent = fit(tip.height * box.height, innerWidth * .43, tip.angle,
          (tip.x - tip.endX) * box.width, (tip.y - tip.endY) * box.height);
        panel.style.setProperty('--word-left', box.left + tip.endX * box.width - origin.left - indent + 'px');
        panel.style.setProperty('--word-top', box.top + tip.endY * box.height - origin.top + 'px');
        panel.style.clipPath = tip.mask(box, origin);
      } catch { fallback(); }
    }
    const request = () => {
      if (active && draw && !frame) frame = requestAnimationFrame(paint);
    };
    control.move = () => {
      if (!frame) paint();
    };
    const mobileScroll = () => { if (!pinned.matches && !reduce.matches) request(); };
    async function start() {
      if (!active || reduce.matches || started || signal.aborted) return;
      started = true;
      try {
        if (!node.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })) return;
        const { createRobot } = await import('../lib/heroRobot');
        if (signal.aborted) return;
        const useGrip = pinned.matches;
        if (useGrip) await document.fonts.load('600 180px "Hubot Sans"');
        if (signal.aborted) return;
        draw = await createRobot(node, '/assets/media/irb4600.glb', signal,
          useGrip ? '/assets/media/gripper-11002495.glb' : '');
        paint();
      } catch { fallback(); }
    }
    const observer = new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting;
      if (active) {
        void start();
        request();
      }
    }, { rootMargin: '100px 0px' });
    const onChange = () => reload(value => value + 1);
    const size = new ResizeObserver(request);
    const language = new MutationObserver(request);
    language.observe(caption, { childList: true, characterData: true, subtree: true });
    size.observe(node);
    observer.observe(host);
    void start();
    node.addEventListener('webglcontextlost', fallback);
    reduce.addEventListener('change', onChange);
    pinned.addEventListener('change', onChange);
    document.addEventListener('visibilitychange', request);
    window.addEventListener('scroll', mobileScroll, { passive: true });
    return () => {
      observer.disconnect();
      language.disconnect();
      panel.style.removeProperty('clip-path');
      host.classList.remove('hm-live');
      stage.classList.remove('hm-grip');
      size.disconnect();
      node.removeEventListener('webglcontextlost', fallback);
      reduce.removeEventListener('change', onChange);
      pinned.removeEventListener('change', onChange);
      document.removeEventListener('visibilitychange', request);
      window.removeEventListener('scroll', mobileScroll);
      cancelAnimationFrame(frame);
      delete control.move;
      lifetime.abort();
    };
  }, [control, revision]);
  return <div className="hm-arm" role="img" aria-label={label}>
    <div className="hm-arm-stills">
      <img src="/assets/media/irb4600-start.webp" alt="" width="1152" height="1152" fetchPriority="high"/>
      <img src="/assets/media/irb4600-turn.webp" alt="" width="1152" height="1152" fetchPriority="low"/>
      <img src="/assets/media/irb4600-end.webp" alt="" width="1152" height="1152" fetchPriority="low"/>
    </div>
    <canvas key={revision} ref={canvas} aria-hidden="true"/>
  </div>;
}

export function Opening({ data }: { data: Copy }) {
  const { t } = data;
  const [index, setIndex] = useState(0);
  const [film, setFilm] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const scene = useRef<HTMLElement>(null);
  const arm = useRef<ArmControl>({progress: 0});
  const scroll = useDesktopMotion();
  useTravel(scene, scroll, f => {
    const node = scene.current!;
    arm.current.progress = f;
    const push = smooth(f, 0, 1);
    node.style.setProperty('--push', String(push));
    node.style.setProperty('--turn', String(1 - Math.abs(2 * push - 1)));
    node.style.setProperty('--exit', String(smooth(f, 0, .46)));
    node.style.setProperty('--focus', String(smooth(f, .53, .9)));
    arm.current.move?.();
    node.querySelector<HTMLElement>('.hm-hero-inner')!.inert = f >= (node.querySelector('.hm-grip') ? .19 : .46);
  });
  useEffect(() => {
    const node = scene.current;
    if (!node || !scroll) return;
    const controls = node.querySelector<HTMLElement>('.hm-hero-inner')!;
    const pointer = (x: number, y: number) => {
      node.style.setProperty('--mx', x + 'px');
      node.style.setProperty('--my', y + 'px');
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') pointer((e.clientX / innerWidth - .5) * 26, (e.clientY / innerHeight - .5) * 18);
    };
    const center = () => pointer(0, 0);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerleave', center);
    return () => {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerleave', center);
      controls.inert = false;
      center();
      for (const v of ['--push','--turn','--exit','--focus']) node.style.removeProperty(v);
    };
  }, [scroll]);
  const slides = [
    ['irb4600', t('Industrial robotics', 'Robótica industrial', 'Robótica industrial')],
    ['trf-home-hub-case-packing', data.flow[2][0]],
    ['trf-home-hub-conveyor-systems', data.products[2][3]],
  ];
  const [image, title] = slides[index];
  const videoTitle = t('Watch the film', 'Assista ao vídeo', 'Ver el vídeo');
  return <section id="top" className="hm-hero" ref={scene}>
    <div className="hm-scene">
    {index === 0 ? <Arm control={arm.current} label={title + ' · IRB 4600 · ' + t('Gripper', 'Garra', 'Pinza') + ' 11002495'}/> :
      <div className="hm-backdrop">
        <div key={image} className="hm-image"><Photo name={image} alt={title} hero /></div>
      </div>}
    <div className="hm-wrap hm-hero-inner">
      <div className="hm-intro">
        <div className="hm-label">Torfresma <b>/</b> {t('Industrial automation', 'Automação industrial', 'Automatización industrial')}</div>
        <h1>{data.headline.split('|').map((line, i) => <span key={line}><span>{line}{i === 1 && <em>.</em>}</span></span>)}</h1>
        <p>{data.lead}</p>
        <div className="hm-buttons">
          <a className="hm-btn" href="#solutions">{data.explore} <Arrow angle={-45}/></a>
          <button className="hm-watch" onClick={() => { setFilm(true); dialog.current?.showModal(); }}>
            <span><svg width="14" height="14" viewBox="0 0 18 18" aria-hidden="true"><path d="M4 1.8v14.4L16 9z" fill="currentColor"/></svg></span>{videoTitle}
          </button>
        </div>
      </div>
      <div className="hm-bottom">
        <a href="#engineering" className="hm-scroll"><Arrow angle={90}/>{t('Scroll to explore', 'Role para explorar', 'Deslice para explorar')}</a>
        <div className="hm-slide">
          <span aria-live="polite">{title}</span>
          <Pager data={data} name={t('Equipment', 'Equipamentos', 'Equipos')} index={index} count={3} change={setIndex} />
        </div>
      </div>
    </div>
    <div className="hm-feature hm-wrap">
      <div>
        <span className="hm-label">{index === 0 ? "IRB 4600" : data.solutions}</span>
        <h2>{index === 0 ? <>
          <span className="hm-carried">{title.split(' ')[0]}</span>{' '}
          <span className="hm-rest">{title.split(' ').slice(1).join(' ')}<em>.</em></span>
        </> : <>{title}<em>.</em></>}</h2>
        <p>{index === 0 ? t('Six axes work together to position each product on the line.',
          'Seis eixos trabalham em conjunto para posicionar cada produto na linha.',
          'Seis ejes trabajan en conjunto para posicionar cada producto en la línea.') : data.flow[index === 1 ? 2 : 4][2]}</p>
      </div>
    </div>
    </div>
    <dialog className="hm-film" ref={dialog} onClose={() => setFilm(false)} aria-label={videoTitle}
      onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <button aria-label={t('Close','Fechar','Cerrar')} className="hm-round" onClick={() => dialog.current?.close()}>×</button>
      {film && <video autoPlay muted controls playsInline aria-label="Torfresma" poster="/assets/media/trf-home-hero-poster.webp">
        <source media="(max-width: 700px)" src="/assets/video/trf-home-hero-mobile.mp4" type="video/mp4" />
        <source src="/assets/video/trf-home-hero.mp4" type="video/mp4" />
      </video>}
    </dialog>
  </section>;
}
