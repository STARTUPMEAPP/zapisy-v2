// Daty po polsku, np. „14 marca 2027”.

export function formatujDzien(iso: string): string {
  return new Date(iso).toLocaleDateString('pl-PL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// Np. „14 marca 2027, godz. 18:00”.
export function formatujDateIGodzine(iso: string): string {
  const godzina = new Date(iso).toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${formatujDzien(iso)}, godz. ${godzina}`
}
