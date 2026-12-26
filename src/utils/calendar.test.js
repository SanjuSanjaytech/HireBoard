import test from 'node:test'
import assert from 'node:assert/strict'
import { buildCalendarEvent } from './calendar.js'

test('buildCalendarEvent creates a valid all-day calendar event and escapes text', () => {
  const event = buildCalendarEvent({ date: '2026-12-26', title: 'Interview, panel; round 2', description: 'Bring notes\nBe early' })
  assert.match(event, /DTSTART;VALUE=DATE:20261226/)
  assert.match(event, /DTEND;VALUE=DATE:20261227/)
  assert.match(event, /SUMMARY:Interview\\, panel\\; round 2/)
  assert.match(event, /DESCRIPTION:Bring notes\\nBe early/)
  assert.match(event, /END:VCALENDAR/)
})

test('buildCalendarEvent rejects malformed dates', () => {
  assert.throws(() => buildCalendarEvent({ date: '2026-02-30', title: 'Interview' }), /valid event date/)
})
