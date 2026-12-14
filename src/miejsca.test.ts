import { describe, expect, test } from 'vitest'
import { policzWolneMiejsca } from './miejsca'

describe('policzWolneMiejsca', () => {
  test('po zwykłym zapisie zostaje o jedno miejsce mniej', () => {
    expect(policzWolneMiejsca(20, 1)).toBe(19)
  })

  test('gdy zostało ostatnie wolne miejsce, pokazuje jedno', () => {
    expect(policzWolneMiejsca(20, 19)).toBe(1)
  })

  test('przy komplecie zapisów nie ma wolnych miejsc', () => {
    expect(policzWolneMiejsca(20, 20)).toBe(0)
  })

  test('gdy zapisów jest więcej niż miejsc, pokazuje zero, a nie liczbę ujemną', () => {
    expect(policzWolneMiejsca(20, 23)).toBe(0)
  })
})
