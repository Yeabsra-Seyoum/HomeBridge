import {
  ArrowUpDown,
  Car,
  Droplets,
  PawPrint,
  Shield,
  Sofa,
  Trees,
  Zap,
  Check,
  type LucideIcon,
} from 'lucide-react';

export const MUST_HAVE_ICONS: Record<string, LucideIcon> = {
  car: Car,
  sofa: Sofa,
  zap: Zap,
  'arrow-up-down': ArrowUpDown,
  droplets: Droplets,
  'paw-print': PawPrint,
  shield: Shield,
  trees: Trees,
};

export const FallbackIcon = Check;
