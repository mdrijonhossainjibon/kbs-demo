import { AppCta } from "@/components/landing/app-cta";
import { Deals } from "@/components/landing/deals";
import { FAQ } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { Footer } from "@/components/landing/footer";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Navbar } from "@/components/landing/navbar";
import { Referral } from "@/components/landing/referral";
import { Stats } from "@/components/landing/stats";
import { Testimonials } from "@/components/landing/testimonials";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Hero />
        <Stats />
        <HowItWorks />
        <Features />
        <Deals />
        <Referral />
        <Testimonials />
        <AppCta />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}