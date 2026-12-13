import { useEffect, useRef } from 'react'
import { Check, Trash2 } from 'lucide-react'

export type Inspiration = { id: string; text: string; createdAt?: string }

export function VaultCheck({ checked, indeterminate = false, onChange, label, text }: { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string; text?: string }) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  }, [indeterminate])

  return (
    <label className="inline-flex items-center gap-2">
      <span className="relative flex size-4 shrink-0 items-center justify-center border border-gray-300 bg-white">
        <input ref={inputRef} type="checkbox" checked={checked} onChange={onChange} aria-label={text ? undefined : label} className="peer absolute inset-0 cursor-pointer appearance-none" />
        {indeterminate ? <span aria-hidden="true" className="pointer-events-none h-px w-2 bg-[#4d5446]" /> : <Check size={10} strokeWidth={2} aria-hidden="true" className="pointer-events-none text-[#4d5446] opacity-0 peer-checked:opacity-100" />}
      </span>
      {text && <span className="text-[13px] leading-6 text-[#41443d]">{text}</span>}
    </label>
  )
}

function formatDate(date?: string) {
  const value = date ? new Date(date) : new Date()
  if (Number.isNaN(value.getTime())) return '—'
  return `${value.getFullYear()}.${String(value.getMonth() + 1).padStart(2, '0')}.${String(value.getDate()).padStart(2, '0')}`
}

export function VaultList({ ideas, onDelete, editing = false, selectedIds = [], onToggle }: { ideas: Inspiration[]; onDelete: (id: string) => void; editing?: boolean; selectedIds?: string[]; onToggle?: (id: string) => void }) {
  if (!ideas.length) {
    return <p className="py-6 text-xs text-[#999d92]">倉庫還是空的，先記下第一個靈感吧。</p>
  }

  return (
    <>
      {ideas.map((idea) => (
        <article key={idea.id} className="flex items-start gap-3 border-b border-[#ecece8] py-4">
          {editing && <span className="mt-1"><VaultCheck checked={selectedIds.includes(idea.id)} onChange={() => onToggle?.(idea.id)} label={`選取靈感：${idea.text}`} /></span>}
          <div className="min-w-0 flex-1">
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
