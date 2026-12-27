import { describe, expect, test } from 'bun:test'
import { tenantDecider } from '@/domain/tenants/aggregate'
import type { TenantEvent } from '@/domain/tenants/events'
import { DomainError } from '@/es/errors'
import { fold } from '@/es/types'

const OWNER = '00000000-0000-0000-0000-00000000000a'
const ADMIN = '00000000-0000-0000-0000-00000000000b'
const MOD = '00000000-0000-0000-0000-00000000000c'
const MEMBER = '00000000-0000-0000-0000-00000000000d'
const OTHER = '00000000-0000-0000-0000-00000000000e'

const UNTIL = '2030-01-01T00:00:00.000Z'

const space: TenantEvent[] = [
  { type: 'TenantCreated', data: { name: 'Acme', slug: 'acme' } },
  { type: 'MemberJoined', data: { userId: OWNER, role: 'owner' } },
  { type: 'MemberJoined', data: { userId: ADMIN, role: 'admin' } },
  { type: 'MemberJoined', data: { userId: MOD, role: 'member' } },
  { type: 'MemberJoined', data: { userId: MEMBER, role: 'member' } },
  { type: 'MemberJoined', data: { userId: OTHER, role: 'member' } },
  { type: 'MemberModeratorSet', data: { userId: MOD, moderator: true } },
]

const state = (...more: TenantEvent[]) => fold(tenantDecider, [...space, ...more])

const timeOut = (actorId: string, userId: string) =>
  tenantDecider.decide(state(), { type: 'TimeOutMember', actorId, userId, until: UNTIL, reason: ' spam ' })

describe('moderators', () => {
  test('an owner or admin makes a member a moderator, once', () => {
    expect(
      tenantDecider.decide(state(), { type: 'SetModerator', actorId: ADMIN, userId: MEMBER, moderator: true }),
    ).toEqual([{ type: 'MemberModeratorSet', data: { userId: MEMBER, moderator: true } }])
    expect(
      tenantDecider.decide(state(), { type: 'SetModerator', actorId: OWNER, userId: MOD, moderator: true }),
    ).toEqual([])
  })

  test('a moderator cannot make moderators', () => {
    expect(() =>
      tenantDecider.decide(state(), { type: 'SetModerator', actorId: MOD, userId: MEMBER, moderator: true }),
    ).toThrow(DomainError)
  })

  test('an admin is not made a moderator - they already can', () => {
    expect(() =>
      tenantDecider.decide(state(), { type: 'SetModerator', actorId: OWNER, userId: ADMIN, moderator: true }),
    ).toThrow(DomainError)
  })

  test('the flag survives a role change and is folded off again', () => {
    expect(state().members[MOD]?.moderator).toBe(true)
    expect(state({ type: 'MemberModeratorSet', data: { userId: MOD, moderator: false } }).members[MOD]?.moderator).toBeUndefined()
  })
})

describe('timeouts', () => {
  test('a moderator times out a member, reason trimmed', () => {
    expect(timeOut(MOD, MEMBER)).toEqual([
      { type: 'MemberTimedOut', data: { userId: MEMBER, until: UNTIL, reason: 'spam' } },
    ])
  })

  test('a plain member cannot time anybody out', () => {
    expect(() => timeOut(MEMBER, OTHER)).toThrow(DomainError)
  })

  test('a moderator cannot time out another moderator or an admin', () => {
    expect(() => timeOut(MOD, ADMIN)).toThrow(DomainError)
    const two = state({ type: 'MemberModeratorSet', data: { userId: OTHER, moderator: true } })
    expect(() =>
      tenantDecider.decide(two, { type: 'TimeOutMember', actorId: MOD, userId: OTHER, until: UNTIL, reason: null }),
    ).toThrow(DomainError)
  })

  test('an admin times out a moderator; only the owner times out an admin', () => {
    expect(timeOut(ADMIN, MOD)).toHaveLength(1)
    expect(timeOut(OWNER, ADMIN)).toHaveLength(1)
  })

  test('nobody times out an owner, or themself', () => {
    expect(() => timeOut(ADMIN, OWNER)).toThrow(DomainError)
    expect(() => timeOut(ADMIN, ADMIN)).toThrow(DomainError)
  })

  test('lifting is a no-op on somebody not timed out, and folds the timeout away', () => {
    expect(tenantDecider.decide(state(), { type: 'LiftTimeout', actorId: ADMIN, userId: MEMBER })).toEqual([])
    const out = state({ type: 'MemberTimedOut', data: { userId: MEMBER, until: UNTIL, reason: null } })
    expect(out.members[MEMBER]?.timedOutUntil).toBe(UNTIL)
    expect(tenantDecider.decide(out, { type: 'LiftTimeout', actorId: MOD, userId: MEMBER })).toEqual([
      { type: 'MemberTimeoutLifted', data: { userId: MEMBER } },
    ])
    const back = state(
      { type: 'MemberTimedOut', data: { userId: MOD, until: UNTIL, reason: null } },
      { type: 'MemberTimeoutLifted', data: { userId: MOD } },
    )
    expect(back.members[MOD]).toEqual({ role: 'member', moderator: true })
  })
})
