// The listing enums the backend accepts, with the labels people see.
export const PROPERTY_TYPES = [
  { value: 'APARTMENT', label: 'Apartment' },
  { value: 'VILLA', label: 'Villa' },
  { value: 'CONDOMINIUM', label: 'Condominium' },
  { value: 'TOWNHOUSE', label: 'Townhouse' },
  { value: 'PENTHOUSE', label: 'Penthouse' },
  { value: 'COMMERCIAL', label: 'Commercial' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const FINISHING_LEVELS = [
  { value: 'RAW', label: 'Raw' },
  { value: 'SEMI_FINISHED', label: 'Semi-Finished' },
  { value: 'FULLY_FINISHED', label: 'Fully Finished' },
  { value: 'LUXURY', label: 'Luxury' },
] as const;

type Option = { value: string; label: string };

function labelOf(options: readonly Option[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value;
}

// Accepts "Fully Finished", "fully-finished" or "FULLY_FINISHED" from a link.
function valueOf(options: readonly Option[], raw: string | null | undefined) {
  const wanted = raw?.trim().toUpperCase().replace(/[\s-]+/g, '_');
  return options.find((option) => option.value === wanted)?.value;
}

export const propertyTypeLabel = (value: string) =>
  labelOf(PROPERTY_TYPES, value);
export const finishingLabel = (value: string) =>
  labelOf(FINISHING_LEVELS, value);
export const parsePropertyType = (raw: string | null | undefined) =>
  valueOf(PROPERTY_TYPES, raw);
export const parseFinishingLevel = (raw: string | null | undefined) =>
  valueOf(FINISHING_LEVELS, raw);
