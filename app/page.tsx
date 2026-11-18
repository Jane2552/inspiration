'use client'

import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUpRight, Lightbulb, Plus, Shuffle, Sparkles } from 'lucide-react'

type Inspiration = { id: string; text: string }
const STORAGE_KEY = 'inspiration-vault-v1'

function shuffle<T,>(items: T[]) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

export default function Page() {
  const [draft, setDraft] = useState('')
  const [ideas, setIdeas] = useState<Inspiration[]>([])
  const [drawn, setDrawn] = useState<Inspiration[]>([])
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
    } catch {
      window.localStorage.removeItem(STORAGE_KEY)
    }
    setReady(true)
  }, [])

  useEffect(() => {
    if (ready) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ideas))
  }, [ideas, ready])

  function saveIdea(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setIdeas((current) => [{ id: crypto.randomUUID(), text }, ...current])
    setDraft('')
  }

  function drawIdeas() {
    if (ideas.length === 0) {
      window.alert('先收藏幾個靈感，再來開盲盒吧。')
      return
    }
    setDrawn(shuffle(ideas).slice(0, 3))
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f6f2] text-[#242821]">
      <div className="mx-auto min-h-screen max-w-6xl px-5 pb-16 sm:px-8 lg:px-12">
        <header className="flex h-[76px] items-center justify-between border-b border-[#e8e7e1]">
          <a href="#top" className="flex items-center gap-2.5 text-sm font-semibold tracking-tight" aria-label="靈感盲盒首頁">
            <span className="flex size-8 items-center justify-center rounded-full bg-[#e8eadf] text-[#59634a]"><Lightbulb size={16} strokeWidth={1.8} /></span>
            靈感盲盒
          </a>
          <span className="text-xs tracking-[0.12em] text-[#878a80]">A LITTLE SPACE FOR IDEAS</span>
        </header>

        <section id="top" className="mx-auto grid max-w-5xl gap-14 pb-16 pt-14 md:grid-cols-[0.9fr_1.1fr] md:items-start md:gap-20 md:pb-24 md:pt-20">
          <div className="pt-1">
            <p className="mb-5 flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-[#858a77]"><span className="h-px w-6 bg-[#a5aa96]" /> 留住那些一閃而過</p>
            <h1 className="max-w-md text-[clamp(2.7rem,6vw,4.6rem)] font-medium leading-[1.08] tracking-[-0.065em]">好點子，<br />值得被<span className="font-serif italic text-[#788266]">收藏。</span></h1>
            <p className="mt-6 max-w-sm text-[15px] leading-7 text-[#777b71]">把日常裡的小發現先收起來。等需要一點新鮮感時，交給盲盒替你重新排列。</p>
            <div className="mt-10 flex items-center gap-3 text-sm text-[#777b71]"><span className="flex size-8 items-center justify-center rounded-full border border-[#e1e2d9]"><ArrowDown size={14} /></span>先寫下你的靈感</div>
          </div>

          <form onSubmit={saveIdea} className="rounded-[22px] border border-[#e8e7e1] bg-[#fcfbf8] p-5 shadow-[0_12px_40px_-32px_rgba(47,52,39,0.28)] sm:p-7">
            <div className="mb-5 flex items-center justify-between">
              <label htmlFor="idea" className="text-sm font-medium">收進靈感倉庫</label>
              <span className="text-xs text-[#95988e]">{ready ? `${ideas.length} 則收藏` : '載入中'}</span>
            </div>
            <textarea id="idea" value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="你又發現咗啲咩呢..." rows={5} className="w-full resize-none rounded-xl border border-[#e9e8e1] bg-[#f8f8f4] px-4 py-4 text-[15px] leading-7 text-[#34382f] outline-none transition placeholder:text-[#a4a69d] focus:border-[#aeb49f] focus:ring-4 focus:ring-[#87916f]/10" />
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-[#a0a197]">一個畫面、一句話、一個念頭</span>
              <button type="submit" disabled={!draft.trim() || !ready} className="inline-flex h-10 items-center gap-2 rounded-full bg-[#31372d] px-5 text-sm font-medium text-white transition hover:bg-[#49513f] disabled:cursor-not-allowed disabled:opacity-40"><Plus size={15} />保存</button>
            </div>
          </form>
        </section>

        <section className="border-t border-[#e5e5de] pt-10 md:pt-12" aria-labelledby="draw-heading">
          <div className="flex flex-col gap-7 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-3 flex items-center gap-2 text-xs font-medium tracking-[0.15em] text-[#858a77]"><Sparkles size={14} /> WHEN YOU NEED A SPARK</p>
              <h2 id="draw-heading" className="text-2xl font-medium tracking-[-0.04em] sm:text-3xl">讓靈感，重新相遇。</h2>
              <p className="mt-2 text-sm text-[#85877f]">每次打開，都是一種新的組合。</p>
            </div>
            <button type="button" onClick={drawIdeas} className="group inline-flex h-14 items-center justify-center gap-3 rounded-full bg-[#788266] px-7 text-[15px] font-medium text-white shadow-[0_8px_24px_-12px_rgba(74,83,59,0.55)] transition hover:-translate-y-0.5 hover:bg-[#687456] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#788266]/25"><Shuffle size={17} />隨機靈感組合<ArrowUpRight size={16} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></button>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-3" aria-live="polite">
            {drawn.length ? drawn.map((idea, index) => (
              <article key={`${idea.id}-${index}`} className="min-h-44 rounded-2xl border border-[#e8e7e1] bg-[#fcfbf8] p-6 transition hover:-translate-y-1 hover:shadow-[0_12px_30px_-24px_rgba(47,52,39,0.35)]">
                <div className="mb-8 flex items-center justify-between"><span className="font-serif text-sm italic text-[#a0a48f]">0{index + 1}</span><span className="size-1.5 rounded-full bg-[#b8bea9]" /></div>
                <p className="whitespace-pre-wrap text-[15px] leading-7 text-[#45493f]">{idea.text}</p>
              </article>
            )) : (
              <div className="col-span-full flex min-h-44 flex-col items-center justify-center rounded-2xl border border-dashed border-[#dedfd6] bg-[#f9f8f4]/70 px-6 text-center">
                <span className="mb-3 flex size-10 items-center justify-center rounded-full bg-[#eeefe8] text-[#899176]"><Sparkles size={17} /></span>
                <p className="text-sm font-medium text-[#62675b]">好奇這次會抽到什麼？</p>
                <p className="mt-1 text-xs text-[#96998f]">收藏一些靈感，再按下組合按鈕。</p>
              </div>
            )}
          </div>
        </section>
        <footer className="mt-14 flex items-center justify-between border-t border-[#e8e7e1] pt-5 text-xs text-[#9a9c93]"><span>把靈光留住，讓想法繼續發芽。</span><span>YOUR PRIVATE IDEA VAULT</span></footer>
      </div>
    </main>
  )
}
