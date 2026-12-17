import { useEffect, useMemo, useState } from 'react';
import { home } from '../content/pages/home';
import { SITE } from '../content/site';
import { Seo } from '../lib/Seo';
import { content, type Copy, type Language } from '../home/content';
import { Brand, Navigation, Opening } from '../home/Opening';
import { Engineering, Technology } from '../home/Engineering';
import { Arrow, Heading, number, Pager, Photo } from '../home/ui';
import '../home/home.css';
import '../home/responsive.css';

function Industries({ data }: { data: Copy }) {
  const { t } = data;
  return <section className="hm-wrap hm-section" id="industries">
    <Heading label={data.industries} title={t('Different industries.|One engineering mindset.', 'Cada indústria, um desafio.|A mesma engenharia.', 'Distintas industrias.|Una visión de ingeniería.')} />
    <div className="hm-markets">
      {data.markets.map(([slug, image, name, description], i) =>
        <a key={slug} href={'/industries/' + slug + '/'}>
          <Photo name={'trf-ind-' + image} sizes="(max-width: 700px) 100vw, 50vw"/>
          <small>{number(i)}</small>
          <div><h3>{name}</h3><p>{description}</p></div><Arrow angle={-45}/>
        </a>)}
    </div>
  </section>;
}

function Solutions({ data }: {data: Copy}) {
  const { t, products } = data;
  const [i, set] = useState(0);
  const [name, image, href, category, detail] = products[i];
  return <section id="solutions" className="hm-wrap hm-section">
    <Heading label={data.solutions} title={t('Designed around your process.', 'Soluções para o seu processo.', 'Soluciones para su proceso.')} />
    <div className="hm-tabs">{products.map(([title], j) => <button aria-pressed={j === i} key={title} onClick={() => set(j)}>{title}</button>)}</div>
    <div className="hm-split hm-product">
      <div key={image} className="hm-photo"><Photo name={image} alt={name} sizes="(max-width: 800px) 100vw, 58vw"/></div>
      <div>
        <div className="hm-info" aria-live="polite" key={name}>
          <div className="hm-label">{category}</div>
          <h3>{name}</h3><p>{detail}</p>
          <a className="hm-text" href={href}>{t('View solution','Ver solução','Ver solución')} <Arrow angle={-45}/></a>
        </div>
        <Pager data={data} index={i} count={products.length} change={set} name={data.solutions}/>
      </div>
    </div>
  </section>;
}

function Company({ data }: {data: Copy}) {
  const { t } = data;
  return <section id="company" className="hm-company"><div className="hm-wrap hm-section hm-split">
    <div>
      <Heading label={data.company} title={t('Engineering built on experience.', 'Experiência que vira engenharia.', 'Ingeniería con experiencia.')} />
      <p>{t('Torfresma has designed industrial machinery since 1993. Our teams follow each line from its first layout through fabrication, assembly, installation and service.',
        'Desde 1993, a Torfresma desenvolve máquinas industriais. Nossas equipes acompanham cada linha do primeiro layout à fabricação, montagem, instalação e assistência técnica.',
        'Desde 1993, Torfresma desarrolla maquinaria industrial. Nuestros equipos acompañan cada línea desde el diseño inicial hasta la fabricación, el montaje, la instalación y el servicio técnico.')}</p>
      <a href="/about/" className="hm-text">{t('About Torfresma','Sobre a Torfresma','Sobre Torfresma')} <Arrow angle={-45}/></a>
    </div>
    <div className="hm-photo"><Photo name="trf-plant-compliance" sizes="(max-width: 800px) 100vw, 52vw"
      alt={t('Torfresma assembly floor','Área de montagem da Torfresma','Planta de montaje de Torfresma')}/>
      <span aria-hidden="true" className="hm-year">1993</span>
    </div>
  </div></section>;
}

function Projects({ data }: {data: Copy}) {
  const { t, cases } = data;
  const [i, set] = useState(0);
  const [name, slug, image, ...notes] = cases[i];
  const labels = [t('Challenge','Desafio','Desafío'), t('Solution','Solução','Solución'), t('Result','Resultado','Resultado')];
  return <section id="projects" className="hm-wrap hm-section">
    <Heading label={data.projects} title={t('Complex challenges.|Engineered solutions.', 'Desafios complexos.|Soluções de engenharia.', 'Retos complejos.|Soluciones de ingeniería.')} />
    <div className="hm-case">
      <div className="hm-photo" key={image}><Photo name={image} alt={name} /></div>
      <div className="hm-case-caption"><h3 aria-live="polite">{name}</h3>
        <Pager data={data} index={i} count={cases.length} change={set} name={data.projects}/></div>
    </div>
    <dl className="hm-notes" key={name}>{notes.map((text, j) => <div key={j}><dt>{labels[j]}</dt><dd>{text}</dd></div>)}</dl>
    <a className="hm-text" href={'/resources/case-studies/' + slug + '/'}>{t('Explore the project','Conheça o projeto','Explorar el proyecto')} <Arrow angle={-45}/></a>
  </section>;
}

function Contact({ data }: {data: Copy}) {
  const { t } = data;
  return <section className="hm-contact" id="contact">
    <Photo name="case-custom-foods-detail"/>
    <div className="hm-wrap hm-section">
      <Heading label={data.contact} title={t('Let’s engineer what’s next.', 'Vamos projetar o próximo passo?', 'Diseñemos el próximo paso.')} />
      <p>{t('Tell us about your challenge. We’ll help you find the right industrial solution.', 'Conte sobre o desafio da sua linha. Vamos encontrar a solução industrial certa para a sua operação.', 'Cuéntenos su desafío. Le ayudaremos a encontrar la solución industrial adecuada.')}</p>
      <div className="hm-buttons">
        <a className="hm-btn" href="/contact/">{data.talk} <Arrow angle={-45}/></a>
        <a className="hm-text" href={SITE.phoneHref}>+1 {SITE.phone} <Arrow angle={-45}/></a>
      </div>
    </div>
  </section>;
}

export default function Home() {
  const [lang, change] = useState<Language>('en');
  useEffect(() => {
    try {
      const value = localStorage.getItem('trf-language');
      if (value === 'pt' || value === 'es') change(value);
    } catch { /* Storage may be disabled. */ }
  }, []);
  useEffect(() => {
    const previous = document.documentElement.lang;
    document.documentElement.lang = lang === 'pt' ? 'pt-BR' : lang;
    return () => { document.documentElement.lang = previous; };
  }, [lang]);
  const data = useMemo(() => content(lang), [lang]);
  const page = useMemo(() => ({ ...home, title: 'Torfresma | ' + data.headline.replace('|', ' '), description: data.lead }), [data]);
  return <div className="hm" lang={lang}>
    <Seo page={page}/>
    <a className="hm-skip" href="#main">{data.t('Skip to content','Ir ao conteúdo','Ir al contenido')}</a>
    <Navigation data={data} lang={lang} choose={value => {
      change(value);
      try { localStorage.setItem('trf-language', value); } catch { /* Session only. */ }
    }}/>
    <main id="main">
      <Opening data={data}/>
      <Engineering data={data}/>
      <Industries data={data}/>
      <Technology data={data}/>
      <Solutions data={data}/>
      <Company data={data}/>
      <Projects data={data}/>
      <Contact data={data}/>
    </main>
    <footer className="hm-wrap hm-footer">
      <Brand/><span>© {SITE.year} Torfresma</span>
      <a href="/privacy-policy/">{data.t('Privacy','Privacidade','Privacidad')}</a>
      <a href="/parts-and-service/">{data.t('Parts & service','Peças e serviços','Piezas y servicio')}</a>
      <a className="hm-round" aria-label={data.t('Back to top','Voltar ao topo','Volver arriba')} href="#top"><Arrow angle={-90}/></a>
    </footer>
  </div>;
}
