export type AppBadgeTone =
  'blue' | 'green' | 'amber' | 'red' | 'gray' | 'glass' | 'dark';

export type AppBadgeSize = 'sm' | 'md';

// Status tones use a light tint of the colour with darker text, and lighter
// text in dark mode, so contrast stays above 4.5:1 in both themes.
// glass and dark are for badges placed on photos and look the same in both.
export const appBadgeToneClasses: Record<AppBadgeTone, string> = {
  blue: 'bg-brand-500/12 text-brand-700 [[data-theme=dark]_&]:text-blue-400',
  green: 'bg-green-600/12 text-green-700 [[data-theme=dark]_&]:text-green-400',
  amber: 'bg-amber-500/15 text-amber-700 [[data-theme=dark]_&]:text-amber-400',
  red: 'bg-red-600/12 text-red-700 [[data-theme=dark]_&]:text-red-400',
  gray: 'bg-base-content/8 text-base-content/75',
  glass: 'bg-white/90 text-gray-900 backdrop-blur-sm',
  dark: 'bg-gray-950/80 text-white backdrop-blur-sm',
};

export const appBadgeSizeClasses: Record<AppBadgeSize, string> = {
  sm: 'badge-sm gap-1 text-[11px]',
  md: 'gap-1.5 text-xs',
};
