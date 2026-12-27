import { describe, expect, it } from 'bun:test'
import { showsCookieNotice } from './cookie-notice'

describe('the cookie notice', () => {
  it('greets a visitor on the public pages', () => {
    for (const path of ['/', '/de', '/bg', '/browse', '/events', '/g/abc', '/join']) {
      expect(showsCookieNotice(path)).toBe(true)
    }
  })

  it('stays off the login form and everything behind it', () => {
    for (const path of ['/login', '/signup', '/de/login', '/tenants', '/t/alpha', '/t/alpha/play/pity-king']) {
      expect(showsCookieNotice(path)).toBe(false)
    }
  })

  it('matches whole segments, so /terms is not /t', () => {
    expect(showsCookieNotice('/terms')).toBe(true)
    expect(showsCookieNotice('/authors')).toBe(true)
  })
})
