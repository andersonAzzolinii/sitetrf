import { useEffect, useRef, useState } from 'react';
import type { TourHandle, TourStop } from '../lib/machineTour';
import type { Copy } from './content';
import { Arrow, Heading, number, Pager, Photo, useDesktopMotion, useTravel } from './ui';

export function Engineering({ data }: { data: Copy }) {
  const { flow, t } = data;
  const scroll = useDesktopMotion();
  const ref = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const touch = useRef<[number, number] | null>(null);
  const [i, set] = useState(0);
  const [playing, play] = useState(false);
  const count = flow.length;
  const shotSizes = '(max-width:760px) 180vw, 100vw';
  const seek = useTravel(ref, scroll, progress => {
    const position = progress * (count - 1);
    const index = Math.round(position);
    if (index !== i) set(index);
    // Continuous camera travel within the shot, independent of the dissolve.
    rail.current?.style.setProperty('--travel', String(position - index));
  });

  function select(index: number, run = false) {
    const next = (index + count) % count;
    play(run);
    set(next);
    seek(next, count);
  }

  useEffect(() => {
    const node = ref.current!;
    const observer = new IntersectionObserver(([entry]) => {
      node.classList.toggle('hm-in-view', entry.isIntersecting);
      if (!entry.isIntersecting) play(false);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Playback is opt-in. Hand the line back to native scrolling as soon as
  // the visitor leaves the shot or scrolls by hand.
  useEffect(() => {
    if (!playing) return;
    const stop = () => play(false);
    const onScroll = () => {
      if (!scroll) return;
      const rect = ref.current!.getBoundingClientRect();
      const expected = (rect.height - innerHeight) * i / (count - 1);
      if (Math.abs(rect.top + expected) > 2) stop();
    };
    const timer = window.setTimeout(() => {
      if (i === count - 1) stop();
      else {
        set(i + 1);
        seek(i + 1, count);
      }
    }, 5500);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('wheel', stop, { passive: true });
    window.addEventListener('touchmove', stop, { passive: true });
    document.addEventListener('visibilitychange', stop);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('wheel', stop);
      window.removeEventListener('touchmove', stop);
      document.removeEventListener('visibilitychange', stop);
    };
  }, [playing, scroll, i, count, seek]);

  const title = t('Six stages. One line.', 'Seis etapas. Uma linha.', 'Seis etapas. Una línea.');
  const action = playing ? t('Pause', 'Pausar', 'Pausar') : t('Play sequence', 'Reproduzir sequência', 'Reproducir secuencia');
  return <section className="hm-track" id="engineering" ref={ref} aria-labelledby="hm-line-title"
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        select(i + (e.key === 'ArrowLeft' ? -1 : 1));
      }
      if (e.key === 'Escape') play(false);
    }}>
    <div className="hm-cinema" data-playing={playing}
      onTouchStart={e => {
        const p = e.touches[0];
        touch.current = e.touches.length === 1 ? [p.clientX, p.clientY] : null;
      }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={e => {
        if (!touch.current) return;
        const p = e.changedTouches[0];
        const dx = p.clientX - touch.current[0];
        const dy = p.clientY - touch.current[1];
        touch.current = null;
        if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.6)) select(i + (dx < 0 ? 1 : -1));
      }}>
      <div className="hm-rail" ref={rail} aria-hidden="true">
        {flow.map(([, image], j) => <div className="hm-frame" data-active={j === i} key={image}>
          <Photo name={image} prepare sizes={shotSizes}/>
        </div>)}
      </div>
      <div className="hm-wrap hm-story">
        <div className="hm-story-head">
          <h2 className="hm-label" id="hm-line-title">{title}</h2>
          <button className="hm-run" aria-label={action} onClick={() => playing ? play(false) : select(i === count - 1 ? 0 : i, true)}>
            <span>{action}</span>
            <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
              <circle cx="23" cy="23" r="21" fill="none" stroke="#ffffff80"/>
              {playing && <circle key={i} className="hm-timer" cx="23" cy="23" r="21" fill="none" strokeWidth="2"
                stroke="var(--green)" pathLength="1" strokeDasharray="1" transform="rotate(-90 23 23)"/>}
              <path fill="currentColor" d={playing ? 'M17 16h4v14h-4zM25 16h4v14h-4z' : 'M19 15.5v15l12-7.5z'}/>
            </svg>
          </button>
        </div>
        <div className="hm-shot">
          <div className="hm-line-text" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
            <div className="hm-reel-index"><b>{number(i)}</b><i/> {number(count - 1)}</div>
            <div key={i} className="hm-take">
              <h3>{flow[i][0]}<span>.</span></h3>
              <p>{flow[i][2]}</p>
            </div>
          </div>
          <Pager data={data} index={i} count={count} change={select} name={title}/>
        </div>
        <div className="hm-stages" role="group" aria-label={title}>
          {flow.map(([name, image], j) => <button key={image} aria-label={name} onClick={() => select(j)} aria-pressed={j === i}>
            <span className="hm-thumb"><Photo name={image} prepare sizes={shotSizes}/></span>
            <span className="hm-shot-name">{name}</span>
          </button>)}
        </div>
      </div>
    </div>
  </section>;
}

const stops: TourStop[] = [
  { cam: [4150, 2760, 3600], look: [925, 930, -750], focus: [], boxX: -1650 },
  { cam: [3000, 2450, 2800], look: [925, 980, -750], focus: [], boxX: -1650 },
  { cam: [-2200, 2050, 2000], look: [-450, 950, -780], focus: [40, 41], boxX: -1100 },
  { cam: [-750, 2150, 1350], look: [620, 1050, -785], focus: [4, 5, 6, 7, 8], boxX: 760 },
  { cam: [1540, 1800, 870], look: [1450, 1190, -790], focus: [2], boxX: 1580 },
  { cam: [4700, 2870, 3400], look: [1150, 880, -750], focus: [], boxX: 2680 },
];

export function Technology({ data }: { data: Copy }) {
  const { t } = data;
  const scroll = useDesktopMotion();
  const ref = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const handle = useRef<TourHandle | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [i, set] = useState(0);
  const auto = scroll && !failed;
  const progress = useRef(0);
  const steps = [
    [t('Case sealer', 'Fechadora de caixas', 'Cerradora de cajas'), t('Follow a case through the machine, from open flaps to a sealed carton.', 'Acompanhe a caixa desde a entrada com as abas abertas até a saída com a fita aplicada.', 'Siga la caja desde la entrada con las solapas abiertas hasta la salida con la cinta aplicada.')],
    [t('Inside the frame', 'Estrutura interna', 'Estructura interna'), t('The panels separate to reveal the frame that supports the folding and taping mechanisms.', 'Os painéis se afastam e revelam a estrutura que sustenta os dobradores e o cabeçote de fita.', 'Los paneles se separan para mostrar la estructura de los plegadores y del cabezal de cinta.')],
    [t('Infeed', 'Entrada', 'Entrada'), t('The open case enters through a guarded tunnel and lines up with the belts.', 'A caixa aberta entra pelo túnel de proteção e se alinha às correias.', 'La caja abierta entra por el túnel de protección y se alinea con las correas.')],
    [t('Flap folders', 'Dobradores', 'Plegadores'), t('Cylinders and rails fold the short flaps first, then the long ones.', 'Cilindros e guias fecham primeiro as abas menores e depois as maiores.', 'Los cilindros y las guías cierran primero las solapas cortas y después las largas.')],
    [t('Tape head', 'Cabeçote de fita', 'Cabezal de cinta'), t('Side rollers center the case so the tape tracks the seam.', 'Roletes laterais centralizam a caixa para aplicar a fita na união das abas.', 'Los rodillos laterales centran la caja para aplicar la cinta sobre la unión.')],
    [t('Discharge', 'Saída', 'Salida'), t('The sealed case leaves the tunnel ready for palletizing.', 'A caixa fechada sai do túnel pronta para a paletização.', 'La caja sellada sale del túnel lista para el paletizado.')],
  ];
  function move(value: number) {
    progress.current = value;
    handle.current?.setProgress(value);
    set(Math.round(value));
  }
  const seek = useTravel(ref, scroll, f => move(f * (stops.length - 1)), false);
  useEffect(() => {
    const node = canvas.current;
    if (!auto || !node) return;
    let disposed = false;
    let started = false;
    let visible = false;
    const onError = () => { if (!disposed) setFailed(true); };
    const sync = () => handle.current?.setActive(visible && !document.hidden);
    const observer = new IntersectionObserver(async ([entry]) => {
      visible = entry.isIntersecting;
      sync();
      if (!visible || started) return;
      started = true;
      try {
        const { mountTour } = await import('../lib/machineTour');
        if (disposed) return;
        handle.current = mountTour({
          canvas: node, modelUrl: '/assets/media/machine-10453224.glb', stops, embedded: true,
          onReady: () => { if (!disposed) setReady(true); }, onError,
        });
        handle.current.setProgress(progress.current);
        sync();
      } catch { onError(); }
    });
    observer.observe(node);
    document.addEventListener('visibilitychange', sync);
    node.addEventListener('webglcontextlost', onError);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      node.removeEventListener('webglcontextlost', onError);
      handle.current?.dispose();
      handle.current = null;
      setReady(false);
    };
  }, [auto]);

  return <section className="hm-tech" id="technology" ref={ref}>
    <div className="hm-pin"><div className="hm-wrap hm-split">
      <div>
        <Heading label={data.technology + ' / ASM 10453224'} title={t('Precision is engineered.', 'Precisão em cada detalhe.', 'Precisión en cada detalle.')} />
        <div className="hm-info" aria-live="polite"><div key={i}><h3>{steps[i][0]}</h3><p>{steps[i][1]}</p></div></div>
        <Pager data={data} name={data.technology} index={i} count={steps.length} change={j => {
          seek(j, steps.length);
          move(j);
        }}/>
        <a className="hm-text" href="/machine-tour/">{t('Full 3D tour', 'Tour 3D completo', 'Recorrido 3D completo')} <Arrow angle={-45}/></a>
      </div>
      <div className="hm-model">
        {!ready && <div className="hm-stills" aria-hidden="true">
          {steps.map(([name], index) => <img key={index} src={'/assets/media/asm-' + index + '.webp'}
            alt={name} width={1200} height={920} loading="lazy" data-active={index === i}/>)}
        </div>}
        <canvas aria-hidden="true" ref={canvas} style={{opacity: ready ? 1 : 0}}/>
      </div>
    </div></div>
  </section>;
}
