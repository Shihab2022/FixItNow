import { HeroSection } from "@/components/home/hero-section";
import { PopularCategories } from "@/components/home/popular-categories";
import { FeaturedServices } from "@/components/home/featured-services";
import { MapFeature } from "@/components/home/map-feature";
import { WhyChooseUs } from "@/components/home/why-choose-us";
import { HowItWorks } from "@/components/home/how-it-works";
import { Testimonials } from "@/components/home/testimonials";
import { TechnicianCTA } from "@/components/home/technician-cta";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { getMe } from "@/service/auth";
import AboutSection from "@/components/home/about";
import Background from "@/components/home/background";
import TopRatedTechnicians from "@/components/home/top-rated-technicians";

export default async function HomePage() {
  const user = await getMe();
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#f8fafc] text-slate-900 transition-colors duration-300 dark:bg-[#060913] dark:text-slate-100">
      <Background />
      <Header user={user?.data?.data || {}} />
      <HeroSection />
      <FeaturedServices />
      <PopularCategories />
      <MapFeature />
      <TopRatedTechnicians />
      <HowItWorks />
      <AboutSection />
      <WhyChooseUs />
      <Testimonials />
      <TechnicianCTA />
      <Footer />
    </div>
  );
}
