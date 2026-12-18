import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from './components/chrome/SiteHeader';
import { SiteFooter } from './components/chrome/SiteFooter';
import { useReveal } from './lib/hooks';

/** Chrome comum a todas as rotas. */
export default function Layout() {
  const { pathname } = useLocation();
  useReveal([pathname]);

  /* volta ao topo ao trocar de rota, como numa navegacao normal */
  useEffect(() => {
    if (pathname === '/' && window.location.hash) {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'instant' });
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [pathname]);

  if (pathname === '/') return <Outlet />;

  return (
    <>
      <SiteHeader />
      <Outlet />
      <SiteFooter />
    </>
  );
}
