export function busDetailsPath(registrationNumber: string | null | undefined, busNumber?: string) {
  const reference = registrationNumber?.trim() || busNumber?.trim();
  if (!reference) throw new Error('A bus registration number or bus number is required.');
  return `/bus/${encodeURIComponent(reference)}`;
}
