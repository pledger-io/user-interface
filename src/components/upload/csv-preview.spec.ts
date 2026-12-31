import { describe, expect, it } from "vitest";
import { firstRecords, splitRecord } from "./csv-preview";

const preview = (text: string) => firstRecords(new TextEncoder().encode(text).buffer)

describe('CSV preview', () => {
  it('keeps only two logical records, including quoted line breaks and escaped quotes', () => {
    const rows = preview('\uFEFFName;Amount;Note\r\n"Shop; ""Blue""\r\nCafe";12,30;\r\n"ignored')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toBe('Name;Amount;Note')
    expect(splitRecord(rows[1], ';')).toEqual(['Shop; "Blue"\r\nCafe', '12,30', ''])
  })

  it('supports a single record, empty cells, and a final record without a newline', () => {
    expect(preview('')).toEqual([])
    expect(preview('a,b\n')).toEqual(['a,b'])
    expect(preview('a,b\n1,2')).toEqual(['a,b', '1,2'])
    expect(splitRecord(',"a,b",', ',')).toEqual(['', 'a,b', ''])
    expect(preview('a\rb\rc')).toEqual(['a', 'b'])
    expect(() => preview('a\n"open')).toThrow()
  })
})
