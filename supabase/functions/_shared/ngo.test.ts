import { describe, expect, it } from 'vitest'
import { NGO, ngoLines } from './ngo'

describe('ngoLines', () => {
  it('has no placeholder text', () => {
    expect(JSON.stringify(NGO)).not.toMatch(/placeholder|example/i)
  })

  it('leaves out the empty registration line', () => {
    expect(ngoLines({ ...NGO, REG_NO: '' }).join('\n')).not.toMatch(/registration/i)
    expect(ngoLines({ ...NGO, REG_NO: 'TEST-1' })[0]).toBe('Registration no.: TEST-1')
  })

  it('prints phone and email on one line, or only the one there is', () => {
    const ngo = { ...NGO, REG_NO: '', PHONE: '1', EMAIL: 'a@b.c' }
    expect(ngoLines(ngo)[1]).toBe('Tel: 1   Email: a@b.c')
    expect(ngoLines({ ...ngo, PHONE: ' ' })[1]).toBe('Email: a@b.c')
    expect(ngoLines({ NGO_NAME: 'x', REG_NO: '', ADDRESS: '', PHONE: '', EMAIL: '', WEBSITE: '' })).toEqual([])
  })
})
