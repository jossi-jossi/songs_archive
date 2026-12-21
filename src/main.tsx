import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { addSong, addSongs, listSongs, storageKey, updateSong, type Song } from './songRepository'
import { parseSongCsv } from './songCsv'
import './style.css'

function App() {
  const [songs, setSongs] = useState<Song[]>([])
  const [filterTags, setFilterTags] = useState<string[]>([])
  function toggleFilterTag(tag: string) {
    setFilterTags(current => current.includes(tag)
      ? current.filter(value => value !== tag)
      : [...current, tag])
  }
  const [query, setQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [artist, setArtist] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [saving, setSaving] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const csvInput = useRef<HTMLInputElement>(null)
  const [importing, setImporting] = useState(false)
  const [importMessage, setImportMessage] = useState('')
  async function importCsv(file?: File) {
    if (!file) return
    setImporting(true)
    setImportMessage('')
    try {
      const inputs = parseSongCsv(await file.text())
      try {
        await addSongs(inputs)
      } catch {
        throw new Error('곡을 저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.')
      }
      await refresh()
      setQuery('')
      setFilterTags([])
      setImportMessage(`${inputs.length}곡을 추가했어요.`)
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : 'CSV 파일을 읽지 못했어요.')
    } finally {
      setImporting(false)
    }
  }
  const tags = [...new Set(songs.flatMap(s => s.tags))]
  const selected = tagsInput.split(',').map(t => t.trim()).filter(Boolean)
  const visible = songs.filter(s => filterTags.every(tag => s.tags.includes(tag)) && [s.title,s.artist].some(v => v.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  async function refresh() {
    try {
      const next = await listSongs()
      setSongs(next)
      setFilterTags(current => current.filter(tag => next.some(song => song.tags.includes(tag))))
      setLoadError(false)
    }
    catch { setLoadError(true) }
  }
  useEffect(() => {
    void refresh()
    const sync = (e: StorageEvent) => { if (!e.key || e.key === storageKey) void refresh() }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function openEditor(song?: Song) {
    setEditingId(song?.id ?? null)
    setTitle(song?.title ?? '')
    setArtist(song?.artist ?? '')
    setTagsInput(song?.tags.join(', ') ?? '')
    setError('')
    dialog.current?.showModal()
    const focused = document.activeElement
    if (focused instanceof HTMLElement && dialog.current?.contains(focused)) focused.blur()
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const input = {title, artist, tags: selected}
    setSaving(true)
    try {
      if (editingId !== null) {
        await updateSong(editingId, input)
      } else {
        await addSong(input)
        setQuery('')
        setFilterTags([])
      }
      await refresh()
      dialog.current?.close()
    } catch { setError('저장하지 못했어요. 곡명, 가수와 브라우저 저장 공간을 확인해 주세요.') }
    finally { setSaving(false) }
  }
  return <>
    <main>
      <section className="hero"><div><h1>노래서랍</h1>
        <div className="hero-actions">
          <button className="primary" onClick={() => openEditor()}><span aria-hidden="true">＋</span>곡 등록</button>
          <button className="primary" disabled={importing} onClick={() => csvInput.current?.click()}>
            <span className="upload-icon" aria-hidden="true" />{importing ? '추가 중…' : '업로드'}
          </button>
        </div>
        <input type="file" hidden ref={csvInput} accept=".csv,text/csv" onChange={event => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          void importCsv(file)
        }}/>
        <p className="import-message" role="status">{importMessage}</p>
      </div><div className="record" aria-hidden="true"><i/></div></section>
      <section className="library" aria-label="곡 목록"><div className="tools"><label className="search"><span aria-hidden="true">⌕</span><input type="search" aria-label="곡명 또는 가수 검색" placeholder="곡명 또는 가수 검색" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
      <div className="filters">
        <button aria-pressed={filterTags.length === 0} onClick={() => setFilterTags([])}>전체</button>
        {tags.map(t => <button key={t} aria-pressed={filterTags.includes(t)} onClick={() => toggleFilterTag(t)}># {t}</button>)}
      </div>
      {loadError ? <p role="alert">저장된 목록을 읽지 못했어요. <button onClick={refresh}>다시 읽기</button></p> : visible.length ? <ul>{visible.map(s => (
        <li className="song-card" key={s.id}>
          <button className="edit-song" onClick={() => openEditor(s)} aria-label={`${s.title} · ${s.artist} 수정`} />
          <i className="note" aria-hidden="true">♫</i><div><strong>{s.title}</strong><p>{s.artist}</p></div>
        </li>
      ))}</ul> : <div className="empty"><i className="note">♫</i><h3>{songs.length ? '조건에 맞는 곡이 없어요' : '아직 등록된 곡이 없어요'}</h3>{songs.length ? <button onClick={()=>{setQuery('');setFilterTags([])}}>전체 목록 보기</button> : <button onClick={() => openEditor()}>첫 번째 곡 등록하기</button>}</div>}
      </section>
    </main>
    <button className="back-to-top" type="button" aria-label="맨 위로 이동" onClick={() => window.scrollTo({
      top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
    })} />
    <dialog ref={dialog} aria-labelledby="dialog-title"><form onSubmit={submit}><div className="tools"><h2 id="dialog-title">{editingId === null ? '곡 등록' : '곡 수정'}</h2><button className="dialog-close" type="button" aria-label="닫기" onClick={()=>dialog.current?.close()}>×</button></div>
      <label>곡명<input name="title" value={title} onChange={e => setTitle(e.target.value)} required placeholder="노래 제목"/></label><label>가수<input name="artist" value={artist} onChange={e => setArtist(e.target.value)} required placeholder="가수 이름"/></label>
      <label>태그<input value={tagsInput} onChange={e=>setTagsInput(e.target.value)} placeholder="쉼표로 구분해 입력"/></label>
      <div className="filters">{[...new Set(['발라드','댄스',...tags])].map(t=><button type="button" key={t} aria-pressed={selected.includes(t)} onClick={()=>setTagsInput((selected.includes(t) ? selected.filter(v=>v!==t) : [...selected,t]).join(', '))}>{t}</button>)}</div>
      {error && <p role="alert">{error}</p>}<button className="save" disabled={saving}>{saving ? '저장 중…' : editingId === null ? '등록하기' : '저장'}</button></form></dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
