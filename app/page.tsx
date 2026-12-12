'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpRight, Lightbulb, Plus, Shuffle, Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type Inspiration = { id: string; text: string; createdAt?: string }
const STORAGE_KEY = 'inspiration-vault-v1'
const DRAW_COUNT_KEY = 'inspiration-vault-draw-count'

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
  const [ready, setReady] = useState(false)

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
    } catch {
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

  function persistDraft() {
    const text = draft.trim()
    if (!text || !ready) return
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
            <button type="button" className="transition hover:text-[#87927c]" onClick={() => setIsVaultOpen(true)}>管理</button>
          </nav>
        </header>

        <section id="top" className="pt-5 sm:pt-8">
          <div className="relative overflow-hidden bg-[#e7eae4]">
            <img src="/inspiration-moment.png" alt="斑駁樹影下的野餐布、茶杯與筆記本" className="h-[220px] w-full object-cover object-center sm:h-[clamp(320px,48vw,520px)]" />
            <div className="absolute bottom-3 right-3 bg-white/90 px-3 py-1.5 text-[9px] tracking-[0.12em] text-[#555a50] sm:bottom-5 sm:right-5 sm:text-[10px]">日々の小さな発見</div>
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
            <textarea id="idea" value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleIdeaKeyDown} placeholder="寫低一啲日常靈感..." rows={4} className="w-full resize-y border-0 border-b border-[#dfe1da] bg-transparent px-0 py-3 text-[15px] leading-7 text-[#34372f] outline-none placeholder:text-[#b0b2aa] focus:border-[#8d9684] focus:ring-0" />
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
              <label className="flex w-fit items-center gap-3 text-[11px] text-[#767b70]">每次抽取
                <select aria-label="每次抽取數量" value={drawCount} onChange={(event) => setDrawCount(Number(event.target.value))} className="h-9 min-w-14 border-b border-[#9ca394] bg-transparent px-2 text-center text-sm text-[#34372f] outline-none focus:border-[#5f6956]">
                  {Array.from({ length: 10 }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1}</option>)}
                </select>
                條
              </label>
            </div>
            <button type="button" onClick={drawIdeas} className="mt-7 inline-flex min-h-12 w-full items-center justify-center gap-3 border border-[#353a32] bg-white/75 px-5 text-[13px] tracking-[0.08em] transition hover:bg-[#353a32] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#87917c] sm:w-auto sm:min-w-56"><Shuffle size={15} strokeWidth={1.5} />隨機抽取靈感</button>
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

      <Dialog open={isVaultOpen} onOpenChange={setIsVaultOpen}>
        <DialogContent className="flex max-h-[80vh] flex-col overflow-hidden">
          <DialogHeader>
            <p className="text-[10px] tracking-[0.18em] text-[#999d92]">03 — YOUR COLLECTION</p>
            <DialogTitle>靈感倉庫</DialogTitle>
            <DialogDescription aria-live="polite">
              目前總共有 <span className="tabular-nums text-[#34372f]">{ready ? ideas.length : '—'}</span> 條靈感
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto border-t border-[#ecece8]">
            {ideas.length ? ideas.map((idea) => (
              <article key={idea.id} className="flex items-start justify-between gap-4 border-b border-[#ecece8] py-4">
                <div className="min-w-0">
                  <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-[#41443d]">{idea.text}</p>
                  <time dateTime={idea.createdAt} className="mt-2 block text-[10px] tracking-[0.08em] text-[#9da096]">{formatDate(idea.createdAt)}</time>
                </div>
                <button type="button" onClick={() => deleteIdea(idea.id)} aria-label={`刪除靈感：${idea.text}`} className="flex size-9 shrink-0 items-center justify-center text-[#a0a399] transition hover:text-[#655e55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4ad98]">
                  <Trash2 size={14} strokeWidth={1.5} />
                </button>
              </article>
            )) : <p className="py-6 text-xs text-[#999d92]">倉庫還是空的，先記下第一個靈感吧。</p>}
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
    </main>
  )
}
