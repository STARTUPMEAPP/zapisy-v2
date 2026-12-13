import { render, screen } from '@testing-library/react'
import App from './App'

test('wyświetla nagłówek strony', () => {
  render(<App />)
  expect(
    screen.getByRole('heading', { name: 'Zapisy na wydarzenie' }),
  ).toBeInTheDocument()
})
