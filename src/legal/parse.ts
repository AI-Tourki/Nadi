export type Block =
  | { kind: 'title' | 'heading' | 'text'; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }

const cells = (line: string) => line.split('|').slice(1, -1).map((cell) => cell.trim())

/** The little Markdown our own legal texts use: # and ## headings, paragraphs, "- " lists and tables. Not for text from people. */
export function parse(markdown: string): Block[] {
  return markdown.trim().split(/\n{2,}/).map((part): Block => {
    const lines = part.split('\n')
    if (part.startsWith('## ')) return { kind: 'heading', text: part.slice(3) }
    if (part.startsWith('# ')) return { kind: 'title', text: part.slice(2) }
    if (part.startsWith('- ')) return { kind: 'list', items: lines.map((line) => line.slice(2)) }
    if (part.startsWith('|')) return { kind: 'table', head: cells(lines[0] ?? ''), rows: lines.slice(2).map(cells) }
    return { kind: 'text', text: part }
  })
}
