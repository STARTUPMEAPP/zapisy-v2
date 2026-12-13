// Decyduje, który widok pokazać, na podstawie adresu strony.

export function czyWidokOrganizatora(sciezka: string): boolean {
  // "/organizator" i "/organizator/" to ten sam adres.
  return sciezka.replace(/\/+$/, '') === '/organizator'
}
