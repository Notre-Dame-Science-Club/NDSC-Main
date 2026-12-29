// The existing text column stores the detail mode first. Old records have no
// list override and continue to show their original image on the directory.
export const cardRatios = {
  native: { label: 'Native ratio · full image', ratio: 'auto', fit: 'contain' },
  landscape: { label: 'Landscape · 16:9', ratio: '16 / 9', fit: 'cover' },
  fit: { label: 'Landscape · 16:9 · fit full poster', ratio: '16 / 9', fit: 'contain' },
  photo: { label: 'Landscape · 4:3', ratio: '4 / 3', fit: 'cover' },
  square: { label: 'Square · 1:1', ratio: '1 / 1', fit: 'cover' },
  portrait: { label: 'Portrait · 4:5', ratio: '4 / 5', fit: 'cover' },
} as const
export type CardRatio = keyof typeof cardRatios
export type CoverMode = 'cover' | 'native'
export type StoredCoverMode = CoverMode | `${CoverMode}:${CardRatio}`

export function readCoverMode(value?: string | null) {
  const [base, override] = (value || '').split(':')
  const detail: CoverMode = base === 'native' ? 'native' : 'cover'
  const card: CardRatio = Object.prototype.hasOwnProperty.call(cardRatios, override)
    ? override as CardRatio : 'native'
  return { detail, card }
}

export function storeCoverMode(detail: CoverMode, card: CardRatio): StoredCoverMode {
  return card === 'native' ? detail : `${detail}:${card}`
}

export function cardImageStyle(value?: string | null) {
  const { card } = readCoverMode(value)
  const choice = cardRatios[card]
  return {
    width: '100%', display: 'block', aspectRatio: choice.ratio, objectFit: choice.fit,
    height: 'auto', maxHeight: card === 'native' ? '65svh' : 'none',
    borderRadius: card === 'native' ? 0 : '14px',
    background: card === 'fit' ? 'linear-gradient(135deg,#e5edf9,#c5d4e9)' : 'transparent',
  } as const
}
