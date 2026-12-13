import { Trash2 } from 'lucide-react'

export type Inspiration = { id: string; text: string; createdAt?: string }

function formatDate(date?: string) {
  const value = date ? new Date(date) : new Date()
  if (Number.isNaN(value.getTime())) return '—'
  return `${value.getFullYear()}.${String(value.getMonth() + 1).padStart(2, '0')}.${String(value.getDate()).padStart(2, '0')}`
}

export function VaultList({ ideas, onDelete }: { ideas: Inspiration[]; onDelete: (id: string) => void }) {
  if (!ideas.length) {
    return <p className="py-6 text-xs text-[#999d92]">倉庫還是空的，先記下第一個靈感吧。</p>
  }

  return (
    <>
      {ideas.map((idea) => (
        <article key={idea.id} className="flex items-start justify-between gap-4 border-b border-[#ecece8] py-4">
          <div className="min-w-0">
            <p className="whitespace-pre-wrap break-words text-[13px] leading-6 text-[#41443d]">{idea.text}</p>
            <time dateTime={idea.createdAt} className="mt-2 block text-[10px] tracking-[0.08em] text-[#9da096]">{formatDate(idea.createdAt)}</time>
          </div>
          <button type="button" onClick={() => onDelete(idea.id)} aria-label={`刪除靈感：${idea.text}`} className="flex size-9 shrink-0 items-center justify-center text-[#a0a399] transition hover:text-[#655e55] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4ad98]">
            <Trash2 size={14} strokeWidth={1.5} />
          </button>
        </article>
      ))}
    </>
  )
}
