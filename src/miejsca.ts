// Ile miejsc zostało wolnych. Nigdy mniej niż zero, nawet gdy zapisów
// jest więcej niż miejsc (np. organizator zmniejszył limit).
// To samo liczy w bazie funkcja `wolne_miejsca` – tu tylko do wyświetlania.
export function policzWolneMiejsca(limitMiejsc: number, liczbaZapisow: number): number {
  return Math.max(limitMiejsc - liczbaZapisow, 0)
}
