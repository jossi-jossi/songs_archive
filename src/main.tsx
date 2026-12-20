import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { addSong, listSongs, storageKey, type Song } from './songRepository'
import './style.css'

function App() {
  const [songs, setSongs] = useState<Song[]>([])
  const [tag, setTag] = useState('')
  const [query, setQuery] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [error, setError] = useState('')
  const [loadError, setLoadError] = useState(false)
  const [saving, setSaving] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const tags = [...new Set(songs.flatMap(s => s.tags))]
  const selected = tagsInput.split(',').map(t => t.trim()).filter(Boolean)
  const visible = songs.filter(s => (!tag || s.tags.includes(tag)) && [s.title,s.artist].some(v => v.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  async function refresh() {
    try { setSongs(await listSongs()); setLoadError(false) }
    catch { setLoadError(true) }
  }
  useEffect(() => {
    void refresh()
    const sync = (e: StorageEvent) => { if (!e.key || e.key === storageKey) void refresh() }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  function open() { setError(''); dialog.current?.showModal() }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const data = new FormData(form)
    setSaving(true)
    try {
      await addSong({title: String(data.get('title')), artist: String(data.get('artist')), tags: selected})
      await refresh()
      setQuery(''); setTag(''); setTagsInput(''); form.reset(); dialog.current?.close()
    } catch { setError('저장하지 못했어요. 곡명, 가수와 브라우저 저장 공간을 확인해 주세요.') }
    finally { setSaving(false) }
  }
  return <>
    <div className="top-inset" aria-hidden="true" />
    <main>
      <section className="hero"><div><h1>나의 노래방 보관함</h1><p>다음에 부를 노래를 태그로 모아두세요.</p><button className="primary" onClick={open}>＋ 곡 등록</button></div><div className="record" aria-hidden="true"><i/></div></section>
      <section className="library"><div className="tools"><h2>곡 목록 <em>{songs.length}</em></h2><label className="search"><span aria-hidden="true">⌕</span><input type="search" aria-label="곡명 또는 가수 검색" placeholder="곡명 또는 가수 검색" value={query} onChange={e=>setQuery(e.target.value)}/></label></div>
      <div className="filters">{['', ...tags].map(t=><button key={t} aria-pressed={t===tag} onClick={()=>setTag(t)}>{t ? '# '+t : '전체'}</button>)}</div>
      {loadError ? <p role="alert">저장된 목록을 읽지 못했어요. <button onClick={refresh}>다시 읽기</button></p> : visible.length ? <ul>{visible.map(s=><li key={s.id}><i className="note">♫</i><div><strong>{s.title}</strong><p>{s.artist}</p></div><div className="labels">{s.tags.map(t=><button key={t} onClick={()=>setTag(t)}># {t}</button>)}</div></li>)}</ul> : <div className="empty"><i className="note">♫</i><h3>{songs.length ? '조건에 맞는 곡이 없어요' : '아직 등록된 곡이 없어요'}</h3>{songs.length ? <button onClick={()=>{setQuery('');setTag('')}}>전체 목록 보기</button> : <button onClick={open}>첫 번째 곡 등록하기</button>}</div>}
      </section>
    </main>
    <dialog ref={dialog} aria-labelledby="dialog-title"><form onSubmit={submit}><div className="tools"><h2 id="dialog-title">곡 등록</h2><button type="button" aria-label="닫기" onClick={()=>dialog.current?.close()}>×</button></div>
      <label>곡명<input name="title" required autoFocus placeholder="노래 제목"/></label><label>가수<input name="artist" required placeholder="가수 이름"/></label>
      <label>태그<input value={tagsInput} onChange={e=>setTagsInput(e.target.value)} placeholder="쉼표로 구분해 입력"/></label>
      <div className="filters">{[...new Set(['발라드','댄스',...tags])].map(t=><button type="button" key={t} aria-pressed={selected.includes(t)} onClick={()=>setTagsInput((selected.includes(t) ? selected.filter(v=>v!==t) : [...selected,t]).join(', '))}>{t}</button>)}</div>
      {error && <p role="alert">{error}</p>}<button className="save" disabled={saving}>{saving ? '저장 중…' : '등록하기'}</button></form></dialog>
  </>
}
createRoot(document.getElementById('root')!).render(<App/>)
