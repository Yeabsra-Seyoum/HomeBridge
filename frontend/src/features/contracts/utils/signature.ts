// The typed signature must be the buyer's name on the contract. Extra spaces
// and upper or lower case do not matter.
function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function matchesSignerName(typedName: string, signerName: string) {
  return normalizeName(typedName) === normalizeName(signerName);
}
