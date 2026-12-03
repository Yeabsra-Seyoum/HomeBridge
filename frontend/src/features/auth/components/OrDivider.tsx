export function OrDivider({ label }: { label: string }) {
  return (
    <div
      className="flex items-center gap-3 text-xs text-base-content/50"
      role="separator"
    >
      <span className="h-px flex-1 bg-base-300" />
      {label}
      <span className="h-px flex-1 bg-base-300" />
    </div>
  );
}
