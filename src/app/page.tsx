import { HeroSection } from "@/components/home/HeroSection";
import { PinnedStudioWork } from "@/components/home/PinnedStudioWork";
import { CapabilitiesSection } from "@/components/home/CapabilitiesSection";
import { AwardsSection } from "@/components/home/AwardsSection";
import { ContactSection } from "@/components/home/ContactSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PinnedStudioWork />
      <CapabilitiesSection />
      <AwardsSection />
      <ContactSection />
    </>
  );
}
