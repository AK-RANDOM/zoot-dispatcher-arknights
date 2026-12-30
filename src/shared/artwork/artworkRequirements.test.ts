import { expect, it } from 'vitest'
import { requiredOperatorArtwork } from './artworkRequirements'
import type { OperatorDataset } from '../operators/operator'

it('requires actual roster appearances without speculative promotions or NPCs', () => {
  const dataset = {
    operators: [
      {
        id: 'char_1037_amiya3',
        defaultArts: [{ avatarId: 'char_1037_amiya3_2', portraitId: 'char_1037_amiya3_2' }],
        skins: [{ avatarId: 'char_skin', portraitId: 'char_skin' }],
      },
    ],
  } as OperatorDataset
  expect(requiredOperatorArtwork(dataset)).toEqual([
    'avatar/char_1037_amiya3_2.png',
    'avatar/char_skin.png',
    'portrait/char_1037_amiya3_2.png',
    'portrait/char_skin.png',
  ])
})
