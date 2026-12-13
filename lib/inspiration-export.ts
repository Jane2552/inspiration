import { Document, Packer, Paragraph, TextRun } from 'docx'
import { saveAs } from 'file-saver'
import * as XLSX from 'xlsx'

type InspirationRow = { text: string; createdAt?: string }

function formatDate(date?: string) {
  const value = date ? new Date(date) : new Date()
  if (Number.isNaN(value.getTime())) return '—'
  return `${value.getFullYear()}.${String(value.getMonth() + 1).padStart(2, '0')}.${String(value.getDate()).padStart(2, '0')}`
}

function byDate(ideas: InspirationRow[]) {
  return [...ideas].sort((left, right) => {
    const leftTime = left.createdAt ? new Date(left.createdAt).getTime() : 0
    const rightTime = right.createdAt ? new Date(right.createdAt).getTime() : 0
    return rightTime - leftTime
  })
}

export function exportInspirationsExcel(ideas: InspirationRow[]) {
  const rows = byDate(ideas).map((idea) => ({ 日期: formatDate(idea.createdAt), 內容: idea.text }))
  const sheet = XLSX.utils.json_to_sheet(rows.length ? rows : [{ 日期: '', 內容: '' }])
  const book = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(book, sheet, '靈感')
  XLSX.writeFile(book, 'inspirations.xlsx')
}

export async function exportInspirationsWord(ideas: InspirationRow[]) {
  const children = byDate(ideas).flatMap((idea) => [
    new Paragraph({
      spacing: { after: 80 },
      children: [new TextRun({ text: formatDate(idea.createdAt), size: 20, color: '999D92' })],
    }),
    new Paragraph({
      spacing: { after: 280 },
      children: [new TextRun({ text: idea.text, size: 24 })],
    }),
  ])
  const document = new Document({
    sections: [{ children: children.length ? children : [new Paragraph('暫時未有靈感')] }],
  })
  saveAs(await Packer.toBlob(document), 'inspirations.docx')
}
