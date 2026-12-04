export function AppSwitch({
  checked,
  onChange,
  disabled = false,
  label,
  size = 'md',
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label: string;
  size?: 'sm' | 'md';
}) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)} className={`relative inline-flex shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${size === 'sm' ? 'h-4 w-7' : 'h-5 w-9'} ${checked ? 'bg-primary' : 'bg-base-content/25'}`}>
    <span aria-hidden="true" className={`absolute rounded-full bg-white shadow-sm transition-transform ${size === 'sm' ? 'left-0.5 size-3' : 'left-0.5 size-4'} ${checked ? size === 'sm' ? 'translate-x-3' : 'translate-x-4' : 'translate-x-0'}`} />
  </button>;
}
