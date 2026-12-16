import { isSupportedLang } from '@/lib/i18n';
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

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSupportedLang(lang)) {
    return null;
  }

  return (
    <>
      <Cursor />
      <Header lang={lang} />
      <Hero lang={lang} />
      <About lang={lang} />
      <Services lang={lang} />
      <Portfolio lang={lang} />
      <Testimonials lang={lang} />
      <Blog lang={lang} />
      <Contact lang={lang} />
      <Company />
      <Footer lang={lang} />
      <Nav lang={lang} />
    </>
  );
}
