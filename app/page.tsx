'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronDown, ClipboardPaste, Download, Lightbulb, Pencil, Plus, Shuffle, Trash2, X } from 'lucide-react'
import { downloadArtworkJpeg, downloadArtworksZip } from '@/lib/artwork-files'
import { exportInspirationsExcel, exportInspirationsWord } from '@/lib/inspiration-export'
import { HeroMarquee } from '@/components/hero-marquee'
import { VaultCheck, VaultList, type Inspiration } from '@/components/vault-list'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
const STORAGE_KEY = 'inspiration-vault-v1'
const DRAW_COUNT_KEY = 'inspiration-vault-draw-count'
const ARTWORKS_KEY = 'myArtworks'
const MAX_IMAGE_BYTES = 2 * 1024 * 1024

type Artwork = { id: string; dataUrl: string; date: string; caption: string; tags: string[] }

function shuffle<T,>(items: T[]) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

function formatDate(date?: string) {
  const value = date ? new Date(date) : new Date()
  if (Number.isNaN(value.getTime())) return '—'
  return `${value.getFullYear()}.${String(value.getMonth() + 1).padStart(2, '0')}.${String(value.getDate()).padStart(2, '0')}`
}

export default function Page() {
  const [draft, setDraft] = useState('')
  const [ideas, setIdeas] = useState<Inspiration[]>([])
  const [drawn, setDrawn] = useState<Inspiration[]>([])
  const [drawCount, setDrawCount] = useState(3)
  const [isVaultOpen, setIsVaultOpen] = useState(false)
  const [vaultEditing, setVaultEditing] = useState(false)
  const [selectedIdeaIds, setSelectedIdeaIds] = useState<string[]>([])
  const [isWorksOpen, setIsWorksOpen] = useState(false)
  const [artworks, setArtworks] = useState<Artwork[]>([])
  const [ready, setReady] = useState(false)
  const [isUploadOpen, setIsUploadOpen] = useState(false)
  const [uploadPreview, setUploadPreview] = useState('')
  const [uploadCaption, setUploadCaption] = useState('')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [editingArtwork, setEditingArtwork] = useState<Artwork | null>(null)
  const [previewArtwork, setPreviewArtwork] = useState<Artwork | null>(null)
  const [editCaption, setEditCaption] = useState('')
  const [editTags, setEditTags] = useState<string[]>([])
  const [uploadDragOver, setUploadDragOver] = useState(false)
  const [duplicateHintVisible, setDuplicateHintVisible] = useState(false)
  const [duplicateHintFading, setDuplicateHintFading] = useState(false)
  const artworkInputRef = useRef<HTMLInputElement>(null)
  const duplicateHintTimersRef = useRef<number[]>([])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed: unknown = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setIdeas(parsed.filter((item): item is Inspiration => typeof item?.id === 'string' && typeof item?.text === 'string'))
        }
      }
      const savedCount = Number(window.localStorage.getItem(DRAW_COUNT_KEY))
      if (Number.isInteger(savedCount) && savedCount >= 1 && savedCount <= 10) setDrawCount(savedCount)
      const savedArtworks = window.localStorage.getItem(ARTWORKS_KEY)
      if (savedArtworks) {
        const parsedArtworks: unknown = JSON.parse(savedArtworks)
        if (Array.isArray(parsedArtworks)) {
          setArtworks(parsedArtworks.flatMap((item) => {
            if (typeof item?.id !== 'string' || typeof item?.dataUrl !== 'string' || typeof item?.date !== 'string') return []
            if (item.caption !== undefined && typeof item.caption !== 'string') return []
            const tags = Array.isArray(item.tags) ? item.tags.filter((tag: unknown): tag is string => typeof tag === 'string') : []
            return [{ id: item.id, dataUrl: item.dataUrl, date: item.date, caption: item.caption ?? '', tags }]
          }))
        }
      }
    } catch (error) {
      console.error('Failed to read localStorage', error)
      window.localStorage.removeItem(STORAGE_KEY)
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas))
  }, [ideas, ready])

  useEffect(() => {
    if (ready) window.localStorage.setItem(DRAW_COUNT_KEY, String(drawCount))
  }, [drawCount, ready])

  useEffect(() => {
    if (!ready) return
    try {
      window.localStorage.setItem(ARTWORKS_KEY, JSON.stringify(artworks))
    } catch (error) {
      console.error('Failed to save artworks', error)
      window.alert('圖片太大，瀏覽器存不下。請換一張較小的圖片。')
    }
  }, [artworks, ready])

  useEffect(() => () => clearDuplicateHintTimers(), [])

  function readArtworkFile(file: File) {
    if (!file.type.startsWith('image/')) {
      console.error('Rejected non-image file', file.type)
      window.alert('請選擇圖片檔案。')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      console.error('Image exceeds 2MB', file.size)
      window.alert('圖片不能超過 2MB，請選擇較小的檔案。')
      return
    }
    const reader = new FileReader()
    reader.onerror = () => {
      console.error('Failed to read image', reader.error)
      window.alert('讀取圖片失敗，請再試一次。')
    }
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        console.error('Unexpected FileReader result', reader.result)
        return
      }
      setUploadPreview(reader.result)
    }
    reader.readAsDataURL(file)
  }

  function handleArtworkChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    readArtworkFile(file)
  }

  function resetUpload() {
    setUploadPreview('')
    setUploadCaption('')
    setSelectedTags([])
    setUploadDragOver(false)
  }

  function closeUpload() {
    setIsUploadOpen(false)
    resetUpload()
  }

  function saveArtwork() {
    if (!uploadPreview || !ready) return
    setArtworks((current) => [{ id: crypto.randomUUID(), dataUrl: uploadPreview, date: new Date().toISOString(), caption: uploadCaption.trim(), tags: selectedTags }, ...current])
    closeUpload()
  }

  function deleteArtwork(id: string) {
    setArtworks((current) => current.filter((artwork) => artwork.id !== id))
  }

  function clearDuplicateHintTimers() {
    duplicateHintTimersRef.current.forEach((timer) => window.clearTimeout(timer))
    duplicateHintTimersRef.current = []
  }

  function hideDuplicateHint() {
    clearDuplicateHintTimers()
    setDuplicateHintVisible(false)
    setDuplicateHintFading(false)
  }

  function showDuplicateHint() {
    clearDuplicateHintTimers()
    setDuplicateHintVisible(true)
    setDuplicateHintFading(false)
    const fadeTimer = window.setTimeout(() => setDuplicateHintFading(true), 2400)
    const hideTimer = window.setTimeout(() => {
      setDuplicateHintVisible(false)
      setDuplicateHintFading(false)
    }, 3000)
    duplicateHintTimersRef.current = [fadeTimer, hideTimer]
  }

  function persistDraft() {
    const text = draft.trim()
    if (!text || !ready) return
    if (ideas.some((idea) => idea.text.trim() === text)) {
      showDuplicateHint()
      return
    }
    hideDuplicateHint()
    setIdeas((current) => [{ id: crypto.randomUUID(), text, createdAt: new Date().toISOString() }, ...current])
    setDraft('')
  }

  function saveIdea(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    persistDraft()
  }

  function handleIdeaKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      persistDraft()
    }
  }

  function drawIdeas() {
    if (ideas.length === 0) {
      window.alert('先收藏幾個靈感，再來開盲盒吧。')
      return
    }
    setDrawn(shuffle(ideas).slice(0, Math.min(drawCount, ideas.length)))
  }

  function deleteIdea(id: string) {
    setIdeas((current) => current.filter((idea) => idea.id !== id))
    setDrawn((current) => current.filter((idea) => idea.id !== id))
    setSelectedIdeaIds((current) => current.filter((item) => item !== id))
  }

  function exitVaultEdit() {
    setVaultEditing(false)
    setSelectedIdeaIds([])
  }

  function toggleIdeaSelection(id: string) {
    setSelectedIdeaIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])
  }

  function toggleSelectAllIdeas() {
    setSelectedIdeaIds(selectedIdeaIds.length === ideas.length ? [] : ideas.map((idea) => idea.id))
  }

  function deleteSelectedIdeas() {
    if (!selectedIdeaIds.length) return
    if (!window.confirm(`確定刪除選中的 ${selectedIdeaIds.length} 條靈感？`)) return
    const ids = new Set(selectedIdeaIds)
    setIdeas((current) => current.filter((idea) => !ids.has(idea.id)))
    setDrawn((current) => current.filter((idea) => !ids.has(idea.id)))
    exitVaultEdit()
  }

  function appendDrawnTags(current: string[]) {
    const next = [...current]
    for (const idea of drawn) {
      const text = idea.text.trim()
      if (text && !next.includes(text)) next.push(text)
    }
    return next
  }

  function openArtworkEditor(artwork: Artwork) {
    setEditingArtwork(artwork)
    setEditCaption(artwork.caption)
    setEditTags([...artwork.tags])
  }

  function saveArtworkEdit() {
    if (!editingArtwork) return
    setArtworks((current) => current.map((artwork) => artwork.id === editingArtwork.id ? { ...artwork, caption: editCaption.trim(), tags: editTags } : artwork))
    setEditingArtwork(null)
  }

  async function downloadOneArtwork(artwork: Artwork, index: number) {
    try {
      await downloadArtworkJpeg(artwork, index)
    } catch (error) {
      console.error('Failed to download artwork', error)
      window.alert('下載失敗，請再試一次。')
    }
  }

  async function downloadAllArtworks() {
    if (!artworks.length) {
      window.alert('暫時未有任何作品。')
      return
    }
    try {
      await downloadArtworksZip(artworks)
    } catch (error) {
      console.error('Failed to download artworks', error)
      window.alert('批量下載失敗，請再試一次。')
    }
  }

  async function exportIdeas(kind: 'excel' | 'word') {
    if (!ideas.length) {
      window.alert('倉庫還是空的，先記下第一個靈感吧。')
      return
    }
    try {
      if (kind === 'excel') exportInspirationsExcel(ideas)
      else await exportInspirationsWord(ideas)
    } catch (error) {
      console.error('Failed to export inspirations', error)
      window.alert('匯出失敗，請再試一次。')
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f8f6] text-[#262823]">
      <div className="mx-auto max-w-[1240px] bg-white px-5 pb-12 sm:px-9 lg:px-14">
        <header className="flex flex-col items-center justify-center gap-5 border-b border-[#ecece8] py-6 sm:gap-6 sm:py-8">
          <a href="#top" className="flex items-center gap-2.5 text-4xl tracking-[0.12em] sm:text-[2.625rem] sm:leading-tight" aria-label="靈感盲盒首頁">
            <Lightbulb size={28} strokeWidth={1.5} className="shrink-0 text-[#67725f]" aria-hidden="true" />
            靈感盲盒<span className="text-[#a8ada1]">.</span>
          </a>
          <nav aria-label="主要導覽" className="flex flex-row items-center gap-6 text-sm tracking-[0.06em]">
            <a className="transition hover:text-[#87927c]" href="#input">輸入</a>
            <a className="transition hover:text-[#87927c]" href="#draw">抽取</a>
            <DropdownMenu>
              <DropdownMenuTrigger className="transition hover:text-[#87927c] data-popup-open:text-[#67725f]">管理</DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setIsVaultOpen(true)}>靈感倉庫</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setIsWorksOpen(true)}>作品倉庫</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </nav>
        </header>

        <section id="top" className="pt-5 sm:pt-8">
          <div className="relative h-[500px] w-full overflow-hidden bg-white">
            {artworks.length === 0 ? (
              <div className="flex h-full w-full items-center justify-center border-2 border-dashed border-gray-200 bg-gray-50">
                <p className="text-xs tracking-[0.06em] text-gray-400">尚未有作品，點擊右下角 + 上傳</p>
              </div>
            ) : (
              <HeroMarquee slides={artworks.map((artwork) => ({ id: artwork.id, src: artwork.dataUrl, alt: artwork.caption || '上傳的作品' }))} />
            )}
            <button type="button" onClick={() => setIsUploadOpen(true)} aria-label="上傳作品" className="absolute bottom-3 right-3 z-30 flex size-9 items-center justify-center rounded-full bg-white/40 text-gray-600 shadow-sm backdrop-blur-sm transition hover:bg-white/90 hover:text-gray-700 sm:bottom-5 sm:right-5">
              <Plus size={16} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
          <div className="flex flex-col gap-2 pt-3 text-[10px] tracking-[0.08em] text-[#777b72] sm:flex-row sm:items-center sm:justify-between">
            <span>collect a little moment, keep it for later.</span>
            <span className="flex items-center gap-1.5">scroll to discover <ArrowDown size={11} /></span>
          </div>
        </section>

        <section id="about" className="grid gap-8 py-16 sm:grid-cols-[1fr_0.75fr] sm:items-end sm:gap-16 sm:px-[10%] sm:py-28">
          <div>
            <p className="mb-5 text-[10px] tracking-[0.18em] text-[#969b8e]">01 — MY IDEA JOURNAL</p>
            <h1 className="max-w-md text-3xl leading-[1.45] tracking-[0.16em] sm:text-4xl">我的<br />靈感庫。</h1>
          </div>
          <div className="max-w-sm border-l border-[#d8dbd2] pl-5 sm:pl-7">
            <p className="text-[13px] leading-7 text-[#73776e]">有些念頭，像午後的光一樣轉瞬即逝。把它們寫下來，留給未來某個需要一點靈感的自己。</p>
            <p className="mt-4 text-[10px] tracking-[0.14em] text-[#999d92]">NOTES FROM EVERYDAY LIFE</p>
          </div>
        </section>

        <section id="input" className="scroll-mt-24 grid gap-10 border-t border-[#e8e9e4] py-10 sm:grid-cols-[0.7fr_1.3fr] sm:gap-16 sm:py-14">
          <div>
            <p className="mb-4 text-[10px] tracking-[0.18em] text-[#999d92]">02 — WRITE IT DOWN</p>
            <h2 className="text-[21px] tracking-[0.14em]">收好一個念頭</h2>
            <p className="mt-2 text-xs text-[#91958b]">A moment worth keeping.</p>
          </div>
          <form onSubmit={saveIdea} className="flex flex-col">
            <label htmlFor="idea" className="sr-only">寫下一條日常靈感</label>
            <textarea id="idea" value={draft} onChange={(event) => { setDraft(event.target.value); if (duplicateHintVisible) hideDuplicateHint() }} onKeyDown={handleIdeaKeyDown} placeholder="寫低一啲日常靈感..." rows={4} className="w-full resize-y border-0 border-b border-[#dfe1da] bg-transparent px-0 py-3 text-[15px] leading-7 text-[#34372f] outline-none placeholder:text-[#b0b2aa] focus:border-[#8d9684] focus:ring-0" />
            <p aria-live="polite" className={`duplicate-hint mt-2 min-h-4 text-[11px] tracking-[0.04em] text-[#9a6f64] ${duplicateHintVisible ? (duplicateHintFading ? 'duplicate-hint-fading' : 'duplicate-hint-visible') : 'duplicate-hint-hidden'}`}>{duplicateHintVisible ? '已經記錄過呢個靈感啦' : ''}</p>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[10px] text-[#a0a39b]">一個畫面，一句話，一個念頭。</span>
              <button type="submit" disabled={!draft.trim() || !ready} className="inline-flex h-9 shrink-0 items-center gap-2 border-b border-[#363a33] px-1 text-xs transition hover:border-[#89947e] hover:text-[#78836e] disabled:cursor-not-allowed disabled:opacity-40">保存 <ArrowUpRight size={13} /></button>
            </div>
          </form>
        </section>

        <section id="vault" className="scroll-mt-24 border-t border-[#e8e9e4] py-10 sm:py-14">
          <button type="button" onClick={() => setIsVaultOpen(true)} className="flex w-full items-end justify-between gap-4 text-left transition hover:text-[#78836e]">
            <span>
              <span className="mb-4 block text-[10px] tracking-[0.18em] text-[#999d92]">03 — YOUR COLLECTION</span>
              <span className="block text-[21px] tracking-[0.14em] text-[#262823]">靈感倉庫</span>
              <span className="mt-2 block text-xs text-[#858980]" aria-live="polite">目前總共有 <span className="tabular-nums text-[#34372f]">{ready ? ideas.length : '—'}</span> 條靈感</span>
            </span>
            <span className="inline-flex min-h-10 items-center border-b border-[#383c34] text-[11px]">查看倉庫</span>
          </button>
        </section>

        <section id="draw" className="scroll-mt-24 relative overflow-hidden border-y border-[#e5e7e0] bg-[#f9faf7] px-5 py-10 sm:px-10 sm:py-14">
          <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(#e5e8e1_1px,transparent_1px),linear-gradient(90deg,#e5e8e1_1px,transparent_1px)] [background-size:28px_28px]" aria-hidden="true" />
          <div className="relative">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-4 text-[10px] tracking-[0.18em] text-[#8e9584]">04 — A LITTLE SURPRISE</p>
                <h2 className="text-[22px] tracking-[0.12em]">讓偶然，帶你遇見靈感。</h2>
                <p className="mt-2 text-xs text-[#858980]">從自己的日常裡，抽出一點新的可能。</p>
              </div>
              <div className="flex w-fit items-center gap-3 text-[11px] text-[#767b70]">每次抽取
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger aria-label="每次抽取數量" className="inline-flex h-9 min-w-10 items-center justify-center gap-1 rounded-none border-b border-gray-800 bg-transparent px-1.5 pb-1 text-sm text-[#34372f] shadow-none transition hover:bg-[#f4f5f1]">
                    <span className="tabular-nums">{drawCount}</span>
                    <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="min-w-24 border-gray-100 shadow-md">
                    {Array.from({ length: 10 }, (_, index) => {
                      const value = index + 1
                      return (
                        <DropdownMenuItem key={value} onClick={() => setDrawCount(value)} className="justify-between text-sm">
                          <span className="tabular-nums">{value}</span>
                          {drawCount === value ? <Check size={14} strokeWidth={1.5} aria-hidden="true" /> : <span className="size-3.5" aria-hidden="true" />}
                        </DropdownMenuItem>
                      )
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
                條
              </div>
            </div>
            <div className="mt-7 flex items-center justify-between gap-4">
              <button type="button" onClick={drawIdeas} className="inline-flex min-h-12 items-center justify-center gap-3 border border-[#353a32] bg-white/75 px-5 text-[13px] tracking-[0.08em] transition hover:bg-[#353a32] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#87917c] sm:min-w-56"><Shuffle size={15} strokeWidth={1.5} />隨機抽取靈感</button>
              <button type="button" onClick={() => setDrawn([])} disabled={drawn.length === 0} aria-label="清空抽取結果" className="flex size-11 shrink-0 items-center justify-center rounded-full text-[#a0a399] transition hover:bg-[#eef0ea] hover:text-[#655e55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4ad98] disabled:pointer-events-none disabled:opacity-30">
                <Trash2 size={16} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
            <div aria-live="polite" className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {drawn.map((idea, index) => (
                <article key={`${idea.id}-${index}`} className="idea-reveal flex min-h-36 flex-col justify-between border border-[#e4e6df] bg-white/90 p-5 sm:min-h-40" style={{ animationDelay: `${index * 100}ms` }}>
                  <div className="flex items-center justify-between text-[10px] tracking-[0.12em] text-[#9ba091]"><span>FOUND IN YOUR NOTES</span><span>0{index + 1}</span></div>
                  <p className="mt-5 whitespace-pre-wrap text-center text-[16px] leading-8 tracking-[0.04em] text-[#41443d]">{idea.text}</p>
                  <span className="mt-4 text-center text-[9px] tracking-[0.1em] text-[#a4a89e]">{formatDate(idea.createdAt)}</span>
                </article>
              ))}
              {drawn.length === 0 && <p className="border-t border-[#dfe2da] py-4 text-center text-[11px] tracking-[0.06em] text-[#8f9588] sm:col-span-2 lg:col-span-3">收集一些生活片段，然後試試隨機抽取。</p>}
            </div>
          </div>
        </section>

        <footer className="flex flex-col gap-2 pt-7 text-[10px] tracking-[0.08em] text-[#969a90] sm:flex-row sm:items-center sm:justify-between">
          <span>日日小記，留住生活的靈光。</span>
          <span className="flex items-center gap-1.5">made for your everyday <Plus size={10} /></span>
        </footer>
      </div>

      <Dialog open={isVaultOpen} onOpenChange={(open) => { setIsVaultOpen(open); if (!open) exitVaultEdit() }}>
        <DialogContent className="flex max-h-[80vh] flex-col overflow-hidden">
          <DialogHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] tracking-[0.18em] text-[#999d92]">03 — YOUR COLLECTION</p>
                <DialogTitle>靈感倉庫</DialogTitle>
                <DialogDescription aria-live="polite" className="mt-1.5">
                  目前總共有 <span className="tabular-nums text-[#34372f]">{ready ? ideas.length : '—'}</span> 條靈感
                </DialogDescription>
                {vaultEditing && (
                  <div className="mt-3">
                    <VaultCheck checked={ideas.length > 0 && selectedIdeaIds.length === ideas.length} indeterminate={selectedIdeaIds.length > 0 && selectedIdeaIds.length < ideas.length} onChange={toggleSelectAllIdeas} label="全選" text="全選" />
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-3 pt-5">
                <button type="button" onClick={() => vaultEditing ? exitVaultEdit() : setVaultEditing(true)} aria-pressed={vaultEditing} className="shrink-0 border-b border-[#383c34] text-[11px] tracking-[0.06em] text-[#34372f] transition hover:text-[#78836e]">批量刪除</button>
                <DropdownMenu modal={false}>
                  <DropdownMenuTrigger className="shrink-0 border-b border-[#383c34] text-[11px] tracking-[0.06em] text-[#34372f] transition hover:text-[#78836e]">匯出</DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => exportIdeas('excel')}>匯出為 Excel (.xlsx)</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => exportIdeas('word')}>匯出為 Word (.docx)</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#ecece8]">
            <VaultList ideas={ideas} onDelete={deleteIdea} editing={vaultEditing} selectedIds={selectedIdeaIds} onToggle={toggleIdeaSelection} />
          </div>
          {vaultEditing && (
            <div className="sticky bottom-0 flex items-center justify-end gap-8 border-t border-[#ecece8] bg-white pt-4">
              <button type="button" onClick={deleteSelectedIdeas} disabled={selectedIdeaIds.length === 0} className="text-[12px] tracking-[0.06em] text-red-500 transition hover:text-red-600 disabled:text-gray-300">刪除</button>
              <button type="button" onClick={exitVaultEdit} className="text-[12px] tracking-[0.06em] text-[#34372f] transition hover:text-[#78836e]">取消</button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isWorksOpen} onOpenChange={setIsWorksOpen}>
        <DialogContent className="flex max-h-[80vh] flex-col overflow-hidden">
          <DialogHeader>
            <p className="text-[10px] tracking-[0.18em] text-[#999d92]">WORKS</p>
            <DialogTitle>作品倉庫</DialogTitle>
            <div className="flex items-center justify-between gap-4">
              <DialogDescription aria-live="polite">
                {artworks.length ? <>目前總共有 <span className="tabular-nums text-[#34372f]">{artworks.length}</span> 件作品</> : '暫時未有任何作品'}
              </DialogDescription>
              <button type="button" onClick={downloadAllArtworks} className="shrink-0 border-b border-[#383c34] text-[11px] tracking-[0.06em] text-[#34372f] transition hover:text-[#78836e]">批量下載</button>
            </div>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#ecece8] py-4">
            {artworks.length ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {artworks.map((artwork, index) => (
                  <figure key={artwork.id} className="min-w-0">
                    <button type="button" onClick={() => setPreviewArtwork(artwork)} aria-label="預覽作品" className="block w-full">
                      <img src={artwork.dataUrl} alt={artwork.caption || '上傳的作品'} className="aspect-square w-full object-cover" />
                    </button>
                    {artwork.caption ? <p className="mt-2 line-clamp-2 text-[12px] leading-5 text-[#41443d]">{artwork.caption}</p> : null}
                    {artwork.tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {artwork.tags.map((tag) => <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{tag}</span>)}
                      </div>
                    )}
                    <figcaption className="mt-2 flex items-center justify-between gap-2 text-[10px] tracking-[0.08em] text-[#9da096]">
                      <time dateTime={artwork.date}>{formatDate(artwork.date)}</time>
                      <span className="flex items-center gap-0.5">
                        <button type="button" onClick={() => downloadOneArtwork(artwork, index)} aria-label="下載作品" className="flex size-7 items-center justify-center text-gray-500 transition hover:text-gray-800">
                          <Download size={16} strokeWidth={1.5} />
                        </button>
                        <button type="button" onClick={() => openArtworkEditor(artwork)} aria-label="編輯作品" className="flex size-7 items-center justify-center text-gray-500 transition hover:text-gray-800">
                          <Pencil size={16} strokeWidth={1.5} />
                        </button>
                        <button type="button" onClick={() => deleteArtwork(artwork.id)} aria-label="刪除作品" className="flex size-7 items-center justify-center text-gray-500 transition hover:text-gray-800">
                          <Trash2 size={16} strokeWidth={1.5} />
                        </button>
                      </span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            ) : (
              <p className="py-10 text-center text-xs tracking-[0.06em] text-[#999d92]">暫時未有任何作品</p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isUploadOpen} onOpenChange={(open) => { if (!open) closeUpload() }}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>上傳作品</DialogTitle>
            <DialogDescription>選擇一張圖片，並為它寫下一句靈感。</DialogDescription>
          </DialogHeader>
          <button
            type="button"
            onClick={() => artworkInputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault()
              setUploadDragOver(true)
            }}
            onDragLeave={() => setUploadDragOver(false)}
            onDrop={(event) => {
              event.preventDefault()
              setUploadDragOver(false)
              const file = event.dataTransfer.files?.[0]
              if (file) readArtworkFile(file)
            }}
            className={`flex min-h-52 w-full items-center justify-center border border-dashed px-4 py-6 text-sm text-[#767b70] transition ${uploadDragOver ? 'border-[#67725f] bg-[#f7f8f4]' : 'border-[#c5c8bf]'}`}
          >
            {uploadPreview ? <img src={uploadPreview} alt="作品預覽" className="max-h-64 w-full object-contain" /> : '點擊或拖拽圖片到此處'}
          </button>
          <input ref={artworkInputRef} type="file" accept="image/*" className="hidden" onChange={handleArtworkChange} />
          <label className="block text-left">
            <span className="sr-only">作品靈感標籤</span>
            <textarea value={uploadCaption} onChange={(event) => setUploadCaption(event.target.value)} placeholder="為這張作品加上靈感標籤..." rows={3} className="w-full resize-y border-0 border-b border-[#dfe1da] bg-transparent px-0 py-3 text-[15px] leading-7 text-[#34372f] outline-none placeholder:text-[#b0b2aa] focus:border-[#8d9684]" />
          </label>
          {drawn.length > 0 && (
            <button type="button" onClick={() => setSelectedTags(appendDrawnTags)} className="inline-flex w-fit items-center gap-2 text-xs text-[#5f6758] transition hover:text-[#34372f]"><ClipboardPaste size={15} strokeWidth={1.5} />貼上抽取內容</button>
          )}
          {selectedTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedTags.map((tag, index) => (
                <span key={`${tag}-${index}`} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {tag}
                  <button type="button" onClick={() => setSelectedTags((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`移除標籤：${tag}`} className="text-gray-400 transition hover:text-gray-700">x</button>
                </span>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={closeUpload}>取消</Button>
            <Button type="button" disabled={!uploadPreview} onClick={saveArtwork}>保存</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editingArtwork !== null} onOpenChange={(open) => { if (!open) setEditingArtwork(null) }}>
        <DialogContent className="max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>編輯作品</DialogTitle>
            <DialogDescription>修改這張作品的說明和標籤。</DialogDescription>
          </DialogHeader>
          {editingArtwork && <img src={editingArtwork.dataUrl} alt={editCaption || '作品預覽'} className="max-h-64 w-full object-contain" />}
          <label className="block text-left">
            <span className="sr-only">作品說明</span>
            <textarea value={editCaption} onChange={(event) => setEditCaption(event.target.value)} placeholder="為這張作品加上靈感標籤..." rows={3} className="w-full resize-y border-0 border-b border-[#dfe1da] bg-transparent px-0 py-3 text-[15px] leading-7 text-[#34372f] outline-none placeholder:text-[#b0b2aa] focus:border-[#8d9684]" />
          </label>
          {drawn.length > 0 && (
            <button type="button" onClick={() => setEditTags(appendDrawnTags)} className="inline-flex w-fit items-center gap-2 text-xs text-[#5f6758] transition hover:text-[#34372f]"><ClipboardPaste size={15} strokeWidth={1.5} />貼上抽取內容</button>
          )}
          {editTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {editTags.map((tag, index) => (
                <span key={`${tag}-${index}`} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                  {tag}
                  <button type="button" onClick={() => setEditTags((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={`移除標籤：${tag}`} className="text-gray-400 transition hover:text-gray-700">x</button>
                </span>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setEditingArtwork(null)}>取消</Button>
            <Button type="button" onClick={saveArtworkEdit}>保存</Button>
          </div>
        </DialogContent>
      </Dialog>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="返回頂部"
        className="fixed bottom-8 right-8 z-50 flex size-11 items-center justify-center rounded-full border border-[#e8e9e4] bg-white text-[#34372f] shadow-[0_4px_18px_rgba(38,40,35,0.14)] transition hover:border-[#353a32] hover:bg-[#353a32] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#87917c]"
      >
        <ArrowUp size={18} strokeWidth={1.5} aria-hidden="true" />
      </button>
      {previewArtwork && (
        <div role="dialog" aria-modal="true" aria-label="作品預覽" className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 p-6" onClick={() => setPreviewArtwork(null)}>
          <button type="button" onClick={() => setPreviewArtwork(null)} aria-label="關閉預覽" className="absolute top-5 right-5 text-white">
            <X size={22} strokeWidth={1.5} />
          </button>
          <img src={previewArtwork.dataUrl} alt={previewArtwork.caption || '作品預覽'} onClick={(event) => event.stopPropagation()} className="max-h-[90vh] max-w-[90vw] object-contain" />
        </div>
      )}
    </main>
  )
}
