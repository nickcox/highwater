export function dates({ start, end }: { start: string; end: string }) {
  const format = (date: string, year: boolean) =>
    new Date(date).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: year ? 'numeric' : undefined,
      timeZone: 'UTC',
    });
  const last = format(end, true);
  return start === end ? last : `${format(start, start.slice(0, 4) !== end.slice(0, 4))}–${last}`;
}
