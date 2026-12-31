"use client";
import Script from 'next/script';
import AppSection from './simandalika/content/AppSection';
import Footer from './simandalika/footer/Footer';
import Hero from './simandalika/hero/Hero';
import ParticlesBackground from './simandalika/hero/ParticlesBackground';
import { useDarkMode } from '@/hooks/useDarkMode';

const arOneSans = {
    className: "font-['AR_One_Sans',sans-serif]",
};

const MainPage = () => {
    const { isDark } = useDarkMode();
    const particleColor = isDark ? "#34d399" : "#004282";
    return (
        <div
            className={`${arOneSans.className} bpom-app-shell min-h-screen bg-white dark:bg-[#0f1722] text-slate-900 dark:text-[#e8eff7] transition-colors duration-300 dark:bg-[radial-gradient(ellipse_at_top_left,rgba(0,66,129,0.28),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(4,164,81,0.16),transparent_55%)]`}
        >
            <ParticlesBackground key={isDark ? "dark" : "light"} particleColor={particleColor} />
            <header>
                <Hero />
            </header>
            <main id="main" className='mb-20 mt-2 relative z-10'>
                <section>
                    {/* <VideoMaklumatSection /> */}
                </section>
                <section className='mt-0'>
                    <AppSection />
                </section>
            </main>
            <Footer />
            <Script src="https://website-widgets.pages.dev/dist/sienna.min.js" strategy="lazyOnload" />
        </div>
    )
}

export default MainPage
