export interface SongInput { title: string; artist: string; tags: string[] }
export interface Song extends SongInput { id: string; createdAt: string }
export const storageKey = 'noraeseorap.songs.v1'

function read(): Song[] {
  const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
  if (!Array.isArray(value) || !value.every(s => s && ['id','title','artist','createdAt'].every(k => typeof s[k] === 'string') && Array.isArray(s.tags) && s.tags.every((t: unknown) => typeof t === 'string'))) {
    throw new Error('저장된 곡 형식을 확인해 주세요.')
  }
  return value
}

function newSongId(): string {
  if (crypto.randomUUID) return crypto.randomUUID()
  // LAN HTTP pages can access getRandomValues even without randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-')
}

export async function listSongs(): Promise<Song[]> { return read() }
export async function addSong(input: SongInput): Promise<Song> {
  const [song] = await addSongs([input])
  return song
}

function normalizeSong(input: SongInput): SongInput {
  const title = input.title.trim()
  const artist = input.artist.trim()
  if (!title || !artist) throw new Error('곡명과 가수를 입력해 주세요.')
  return { title, artist,
    tags: [...new Set(input.tags.map(t => t.trim()).filter(Boolean))] }
}

async function writeSongs(change: (songs: Song[]) => Song[]) {
  const save = () => localStorage.setItem(storageKey, JSON.stringify(change(read())))
  if (navigator.locks) await navigator.locks.request(storageKey, save)
  else save()
}

export async function updateSong(id: string, input: SongInput) {
  const fields = normalizeSong(input)
  await writeSongs(songs => {
    const index = songs.findIndex(song => song.id === id)
    if (index < 0) throw new Error('수정할 곡을 찾을 수 없어요.')
    songs[index] = { ...songs[index], ...fields }
    return songs
  })
}

export async function addSongs(inputs: SongInput[]): Promise<Song[]> {
  const songs = inputs.map(input => ({
    ...normalizeSong(input), id: newSongId(), createdAt: new Date().toISOString()
  }))
  await writeSongs(existing => [...songs, ...existing])
  return songs
}
