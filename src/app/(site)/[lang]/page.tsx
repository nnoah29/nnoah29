import { isSupportedLang } from '@/lib/i18n';
import { getHomePageData } from '@/lib/backend/publicData';
import { Cursor } from '@/components/Cursor';
import { Header } from '@/components/Header';
import { Hero } from '@/components/home/Hero';
import { About } from '@/components/home/About';
import { Services } from '@/components/home/Services';
import { Portfolio } from '@/components/home/Portfolio';
import { Testimonials } from '@/components/home/Testimonials';
import { Blog } from '@/components/home/Blog';
import { Contact } from '@/components/home/Contact';
import { Company } from '@/components/home/Company';
import { Footer } from '@/components/Footer';
import { Nav } from '@/components/Nav';

export const revalidate = 3600;

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSupportedLang(lang)) {
    return null;
  }

  const data = await getHomePageData();
  const overrides = data.content[lang];

  return (
    <>
      <Cursor />
      <Header lang={lang} />
      <Hero
        lang={lang}
        overrides={overrides}
        cvUrl={data.cvUrl}
        photoUrl={data.photoUrl}
      />
      <About lang={lang} overrides={overrides} />
      <Services lang={lang} overrides={overrides} />
      <Portfolio lang={lang} initialProjects={data.projects} overrides={overrides} />
      <Testimonials lang={lang} initialTestimonials={data.testimonials} overrides={overrides} />
      <Blog lang={lang} initialPosts={data.posts} overrides={overrides} />
      <Contact lang={lang} overrides={overrides} />
      <Company />
      <Footer lang={lang} overrides={overrides} />
      <Nav lang={lang} overrides={overrides} />
    </>
  );
}
