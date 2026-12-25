import { describe, expect, it, vi } from 'vitest'
import { AppError, toAppError, unwrap } from '@/lib/result'

describe('toAppError', () => {
  it('should pass on codes our own functions raise', () => {
    expect(toAppError({ code: 'P0001', message: 'rate_limited' }).code).toBe('rate_limited')
  })
  it('should not expose database wording when the error is unexpected', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(toAppError({ code: 'XX000', message: 'relation secret_table' }).message).toBe('unexpected')
    expect(toAppError({ code: 'P0001', message: 'something new' }).code).toBe('unexpected')
    log.mockRestore()
  })
})

it('should treat an empty lookup as not found', () => {
  expect(() => unwrap({ data: null, error: null })).toThrow(new AppError('not_found'))
})
