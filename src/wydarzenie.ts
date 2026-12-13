// Dane wydarzenia. Żeby zmienić wydarzenie, wystarczy zmienić wartości poniżej.

export const wydarzenie = {
  nazwa: 'Warsztaty z vibecodingu',
  // Data w formacie RRRR-MM-DD
  data: '2027-03-14',
  // Godzina w formacie GG:MM
  godzina: '18:00',
  miejsce: 'Biblioteka Miejska',
  opis: 'Praktyczne warsztaty, na których zbudujesz prostą aplikację z pomocą sztucznej inteligencji. Nie musisz umieć programować – wystarczy ciekawość i własny laptop.',
  liczbaMiejsc: 20,
}

export type Wydarzenie = typeof wydarzenie
