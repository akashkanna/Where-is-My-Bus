export function busDetailsPath(busNumber: string) {
  const slug = busNumber.toLowerCase();
  if (/^[A-Za-z0-9_-]+$/.test(busNumber) && !/^\d+$/.test(busNumber) && slug !== 'by-number') {
    return `/bus/${slug}`;
  }
  return `/bus/by-number?number=${encodeURIComponent(busNumber)}`;
}
