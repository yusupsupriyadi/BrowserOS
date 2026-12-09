import { describe, expect, it } from 'bun:test'
import { addSpace, createDefaultState, parseState } from './spaces.model'
import { setSpaceColor, windowAccents } from './spaces.theme'
import { SPACE_COLORS } from './spaces.types'

describe('space colours', () => {
  it('keeps a known colour and drops an unknown one when loading', () => {
    const base = createDefaultState()
    const raw = {
      ...base,
      spaces: [
        { ...base.spaces[0], color: 'sky' },
        { id: 'x', name: 'Other', icon: 'star', color: 'neon' },
      ],
    }
    const parsed = parseState(raw)
    expect(parsed.spaces[0].color).toBe('sky')
    expect(parsed.spaces[1].color).toBeUndefined()
  })

  it('sets and clears a colour', () => {
    const state = createDefaultState()
    const id = state.spaces[0].id
    expect(setSpaceColor(state, id, 'rose').spaces[0].color).toBe('rose')
    expect(
      setSpaceColor(setSpaceColor(state, id, 'rose'), id, null).spaces[0].color,
    ).toBeUndefined()
  })

  it('gives each window the colour of the space it shows', () => {
    let state = createDefaultState()
    state = addSpace(state, { name: 'Work' }).state
    const [personal, work] = state.spaces
    state = setSpaceColor(state, work.id, 'teal')
    const accents = windowAccents(
      state,
      { '2': work.id, '3': 'gone' },
      [1, 2, 3],
    )
    expect(accents).toEqual({
      1: personal.color ? SPACE_COLORS[personal.color] : '',
      2: SPACE_COLORS.teal,
      3: '',
    })
  })
})
