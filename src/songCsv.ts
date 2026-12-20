import { parse } from 'csv-parse/browser/esm/sync'
import type { SongInput } from './songRepository'

export function parseSongCsv(text: string): SongInput[] {
  let rows: string[][]
  try {
    rows = parse(text, { bom: true, trim: true, skip_empty_lines: true })
  } catch {
    throw new Error('CSV의 열 개수와 큰따옴표를 확인해 주세요. 쉼표가 들어간 값은 큰따옴표로 감싸 주세요.')
  }
  const headers = (rows.shift() ?? []).map(value => value.trim().toLowerCase())
  const title = headers.findIndex(value => ['곡명', '제목', 'title'].includes(value))
  const artist = headers.findIndex(value => ['가수', 'artist'].includes(value))
  const tags = headers.findIndex(value => ['태그', 'tags'].includes(value))
  if (title < 0 || artist < 0) throw new Error('첫 줄에 곡명과 가수 열이 필요해요. 태그 열은 선택 사항이에요.')
  if (!rows.length) throw new Error('CSV에 추가할 곡이 없어요.')
  return rows.map((row, index) => {
    if (!row[title].trim() || !row[artist].trim()) {
      throw new Error(`곡 목록의 ${index + 1}번째 곡에 곡명 또는 가수가 비어 있어요.`)
    }
    return { title: row[title], artist: row[artist], tags: (row[tags] ?? '').split(',') }
  })
}
