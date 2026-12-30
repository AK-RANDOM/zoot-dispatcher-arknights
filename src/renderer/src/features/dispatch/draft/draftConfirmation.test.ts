import { describe, expect, it } from 'vitest'
import { draftConfirmationCopy } from './draftConfirmation'

describe('Draft action confirmation copy', () => {
  it('identifies operator actions without deriving gameplay legality', () => {
    expect(
      draftConfirmationCopy({
        type: 'draft-action',
        action: { type: 'pick', operatorId: 'char_001' },
        operatorName: 'Exusiai',
      }),
    ).toMatchObject({
      title: 'Pick Exusiai?',
      confirmLabel: 'Pick',
    })

    expect(
      draftConfirmationCopy({
        type: 'draft-action',
        action: { type: 'hold', operatorId: 'char_001' },
        operatorName: 'Exusiai',
      }),
    ).toMatchObject({
      title: 'Hold Exusiai?',
      confirmLabel: 'Hold',
    })
  })

  it('covers every non-operator Draft action', () => {
    const actions = [
      { type: 'forfeit' },
      { type: 'reroll' },
      { type: 'release-hold' },
      { type: 'slot-expansion' },
    ] as const

    expect(
      actions.map((action) => draftConfirmationCopy({ type: 'draft-action', action }).confirmLabel),
    ).toEqual(['Forfeit', 'Reroll', 'Release', 'Expand'])
  })

  it('treats New Draft as a session replacement confirmation', () => {
    expect(draftConfirmationCopy({ type: 'new-draft' })).toMatchObject({
      title: 'Start a new Draft?',
      confirmLabel: 'New Draft',
      suppressionLabel: 'Skip Draft confirmations in the new Draft',
    })
  })

  it.each([
    [4, 'Gain 4 points'],
    [-1, 'Spend 1 point'],
    [0, 'Free'],
  ] as const)(
    'reports the net Forfeit change of %i even in a terminal warning',
    (pointDelta, label) => {
      for (const terminalAfterAction of [true, false]) {
        const { body } = draftConfirmationCopy({
          type: 'draft-action',
          action: { type: 'forfeit' },
          pointDelta,
          terminalAfterAction,
        })
        expect(body).toContain('lose one open squad slot')
        expect(body).toContain(label)
        expect(body.includes('end immediately')).toBe(terminalAfterAction)
      }
    },
  )

  it('uses an explicit non-suppressible warning copy for known terminal actions', () => {
    expect(
      draftConfirmationCopy({
        type: 'draft-action',
        action: { type: 'pick', operatorId: 'char_001' },
        operatorName: 'Exusiai',
        terminalAfterAction: true,
      }),
    ).toEqual({
      title: 'Pick Exusiai and end the Draft?',
      body: 'The Draft will end immediately because no valid moves will remain.',
      confirmLabel: 'Pick',
      suppressionLabel: 'Terminal-action warnings cannot be disabled for this Draft',
    })
  })
})
