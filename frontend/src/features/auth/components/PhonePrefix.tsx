// The fixed Ethiopian country code in front of the phone input.
export function PhonePrefix() {
  return (
    <span className="flex shrink-0 items-center gap-1.5 border-r border-base-300 pr-2.5 text-sm font-medium text-base-content">
      <span aria-hidden className="text-base leading-none">
        🇪🇹
      </span>
      +251
    </span>
  );
}
