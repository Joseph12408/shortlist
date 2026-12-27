import { Footer } from "@/components/layout/footer";
import { Hero } from "@/components/landing/hero";
import { ProductTour } from "@/components/landing/product-tour";
import { SmoothScroll } from "@/components/landing/smooth-scroll";
import "@/components/landing/landing.css";
import { Pricing } from "@/components/landing/pricing";
import { Faq } from "@/components/landing/faq";
import { CTASection } from "@/components/landing/cta-section";

export default function Home() {
  return (
    <div className="home-soft flex min-h-screen flex-col font-sans">
      <SmoothScroll />
      <main className="flex-1">
        <Hero />
        <ProductTour />
        <Pricing />
        <Faq />
        <CTASection />
      </main>
      <Footer />
    </div>
  );
}
