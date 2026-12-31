import { useEffect, useState } from "react";
import RestAPI from "../../core/repositories/rest-api";

// Scan before decoding so the preview never retains a substring of the entire statement.
// A quoted cell may contain a line break. Doubled quotes toggle twice, leaving the state intact.
export const firstRecords = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer)
  const records: string[] = []
  const decoder = new TextDecoder()
  let start = 0
  let quoted = false
  for (let i = 0; i < bytes.length && records.length < 2; i++) {
    if (bytes[i] === 34) quoted = !quoted
    if (quoted || (bytes[i] !== 10 && bytes[i] !== 13)) continue
    records.push(decoder.decode(bytes.subarray(start, i)))
    if (bytes[i] === 13 && bytes[i + 1] === 10) i++
    start = i + 1
  }
  if (quoted) throw new Error('Unclosed CSV field')
  if (records.length < 2 && start < bytes.length) records.push(decoder.decode(bytes.subarray(start)))
  return records
}

export const splitRecord = (record: string | undefined, delimiter: string) => {
  if (record === undefined) return []
  const cells: string[] = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < record.length; i++) {
    const char = record[i]
    if (char === '"') {
      if (quoted && record[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && char === delimiter) {
      cells.push(cell)
      cell = ''
    } else cell += char
  }
  return [...cells, cell]
}

export const useCsvPreview = (fileCode?: string) => {
  const [preview, setPreview] = useState<{ code: string, records: string[] }>()
  useEffect(() => {
    if (!fileCode) return
    const controller = new AbortController()
    RestAPI.get<ArrayBuffer>(`files/${ encodeURIComponent(fileCode) }`, {
      responseType: 'arraybuffer', signal: controller.signal
    })
      .then(firstRecords)
      .catch(() => [])
      .then(records => {
        if (!controller.signal.aborted) setPreview({ code: fileCode, records })
      })
    return () => controller.abort()
  }, [fileCode])
  return preview && preview.code === fileCode ? preview.records : undefined
}
