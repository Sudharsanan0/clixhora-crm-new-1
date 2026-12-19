import { BrandSlider } from '@/components/ui/hero-01-utils/brand-slider';
import { Header } from '@/components/ui/hero-01-utils/header';
import { HeroSection } from '@/components/ui/hero-01-utils/hero';

export { BrandSlider, Header, HeroSection };

export interface Hero01Props {
  onOpenDemo: () => void;
}

export function Hero01({ onOpenDemo }: Hero01Props) {
  return (
    <>
      <Header onOpenDemo={onOpenDemo} />
      <HeroSection onOpenDemo={onOpenDemo} />
      <BrandSlider />
    </>
  );
}

