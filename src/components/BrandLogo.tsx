import yajamaanLogo from '@/assets/yajamaan-crm-logo.png';
import yajamaanLogoDark from '@/assets/yajamaan-crm-logo-dark.png';
import { useTheme } from '@/lib/theme-context';

export interface BrandLogoProps {
  className?: string;
}

export function BrandLogo({ className = 'h-10 w-auto object-contain' }: BrandLogoProps) {
  const { theme } = useTheme();
  return (
    <img
      src={theme === 'dark' ? yajamaanLogoDark : yajamaanLogo}
      alt="Yajamaan CRM"
      className={className}
    />
  );
}
