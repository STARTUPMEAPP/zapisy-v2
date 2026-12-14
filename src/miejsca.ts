// Ile miejsc zostało wolnych. Nigdy mniej niż zero, nawet gdy zapisów
// jest więcej niż miejsc (nadmiarowe osoby są na liście rezerwowej).
// To samo liczy w bazie funkcja `wolne_miejsca` – tu tylko do wyświetlania.
export function policzWolneMiejsca(limitMiejsc: number, liczbaZapisow: number): number {
  return Math.max(limitMiejsc - liczbaZapisow, 0)
}

// Dzieli zapisy (ułożone w kolejności zapisu) na listę główną i rezerwową:
// pierwsze `limitMiejsc` osób ma miejsce, reszta czeka w kolejce.
// Tę samą zasadę stosuje baza w funkcji `moja_pozycja_rezerwowa`.
export function podzielNaListy<T>(
  zapisy: T[],
  limitMiejsc: number,
): { glowna: T[]; rezerwowa: T[] } {
  return {
    glowna: zapisy.slice(0, limitMiejsc),
    rezerwowa: zapisy.slice(limitMiejsc),
  }
}
