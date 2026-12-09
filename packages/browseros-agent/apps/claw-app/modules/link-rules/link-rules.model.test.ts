import { describe, expect, it } from 'bun:test'
import { addSpace, createDefaultState } from '@/modules/spaces/spaces.model'
import {
  browserRules,
  normalizeHost,
  parseRules,
  ruleFor,
} from './link-rules.model'

describe('normalizeHost', () => {
  it('keeps only the host, lower case, without www', () => {
    expect(normalizeHost(' https://WWW.GitHub.com/pulls?q=1 ')).toBe(
      'github.com',
    )
    expect(normalizeHost('docs.google.com')).toBe('docs.google.com')
    expect(normalizeHost('localhost:3000/x')).toBe('localhost')
    expect(normalizeHost('   ')).toBe('')
  })
})

describe('ruleFor', () => {
  const rules = [
    { id: 'a', host: 'github.com', spaceId: 'work' },
    { id: 'b', host: 'mail.google.com', spaceId: 'personal' },
  ]

  it('matches the host and its subdomains', () => {
    expect(ruleFor('github.com', rules)?.id).toBe('a')
    expect(ruleFor('gist.github.com', rules)?.id).toBe('a')
  })

  it('does not match a lookalike host', () => {
    expect(ruleFor('evilgithub.com', rules)).toBeUndefined()
    expect(ruleFor('google.com', rules)).toBeUndefined()
  })
})

describe('parseRules', () => {
  it('keeps well-formed rules and drops the rest', () => {
    expect(
      parseRules([
        { id: 'a', host: 'GitHub.com', spaceId: 'w' },
        { id: 'b', host: '', spaceId: 'w' },
        { host: 'x.com' },
        'junk',
      ]),
    ).toEqual([{ id: 'a', host: 'github.com', spaceId: 'w' }])
    expect(parseRules(undefined)).toEqual([])
    expect(parseRules({ not: 'a list' })).toEqual([])
  })
})

describe('browserRules', () => {
  it('writes each rule with its space name for the browser, skipping deleted spaces', () => {
    let state = createDefaultState()
    state = addSpace(state, { name: 'Work' }).state
    const work = state.spaces[1]
    expect(
      browserRules(
        [
          { id: 'a', host: 'github.com', spaceId: work.id },
          { id: 'b', host: 'x.com', spaceId: 'gone' },
        ],
        state,
      ),
    ).toBe(JSON.stringify([{ host: 'github.com', space: 'Work' }]))
  })
})
