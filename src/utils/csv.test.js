import test from 'node:test'
import assert from 'node:assert/strict'
import { toCsv } from './csv.js'

test('toCsv quotes cells, escapes quotes, and prevents spreadsheet formulas', () => {
  const csv = toCsv([{ title: '=1+1', company: 'A "great", Inc.' }], [
    { label: 'Title', value: row => row.title },
    { label: 'Company', value: row => row.company },
  ])
  assert.equal(csv, '"Title","Company"\r\n"\'=1+1","A ""great"", Inc."')
})

test('toCsv handles empty values and multiline text safely', () => {
  assert.equal(toCsv([{ notes: 'first line\nsecond line', empty: null }], [
    { label: 'Notes', value: row => row.notes },
    { label: 'Empty', value: row => row.empty },
  ]), '"Notes","Empty"\r\n"first line\nsecond line",""')
})
