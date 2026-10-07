import { Head } from 'vite-react-ssg';
import type { Page } from '../content/types';
import { SITE } from '../content/site';

const ORIGIN = import.meta.env.VITE_SITE_ORIGIN ?? 'https://example.com';

/**
 * Title, description, canonical, Open Graph e JSON-LD por pagina.
 *
 * Usa o <Head> do vite-react-ssg, nao useEffect: so assim as tags entram no
 * HTML gerado no build. Com useEffect elas so apareceriam depois do JS rodar,
 * e o HTML estatico sairia sem <title> — foi o que aconteceu na primeira
 * tentativa.
 */
export function Seo({ page }: { page: Page }) {
  const url = ORIGIN + page.route;
  const img = page.ogImage ? ORIGIN + page.ogImage : undefined;

  const jsonLd = page.jsonLd?.length
    ? page.jsonLd
    : [
        {
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          name: page.title,
          description: page.description,
          url,
          isPartOf: {
            '@type': 'WebSite',
            name: SITE.name,
            url: ORIGIN,
          },
        },
        ...(page.breadcrumbs?.length
          ? [
              {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: page.breadcrumbs.map((c, i) => ({
                  '@type': 'ListItem',
                  position: i + 1,
                  name: c.label,
                  ...(c.to ? { item: ORIGIN + c.to } : {}),
                })),
              },
            ]
          : []),
      ];

  return (
    <Head>
      <title>{page.title}</title>
      <meta name="description" content={page.description} />
      <link rel="canonical" href={url} />
      {/* versao Markdown da pagina, como no original */}
      <link
        rel="alternate"
        type="text/markdown"
        href={ORIGIN + (page.route === '/' ? '/index.md' : page.route.replace(/\/$/, '') + '.md')}
      />

      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE.name} />
      <meta property="og:title" content={page.title} />
      <meta property="og:description" content={page.description} />
      <meta property="og:url" content={url} />
      <meta property="og:locale" content="en_US" />
      {img && <meta property="og:image" content={img} />}
      {img && <meta property="og:image:width" content="1200" />}
      {img && <meta property="og:image:height" content="630" />}

      <meta name="twitter:card" content="summary_large_image" />
      {img && <meta name="twitter:image" content={img} />}

      <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
    </Head>
  );
}
