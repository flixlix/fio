import { CodeBadge } from "@/components/code-badge"
import { itemTone } from "@/components/code-tone"
import { ItemLink } from "@/components/item-link"
import type { SiteIndex } from "@/data/site-index"
import { itemCode, resolveItem } from "@/data/site-search"

type Block =
  | { id: string; type: "p"; text: string }
  | { id: string; type: "ul"; items: { id: string; text: string }[] }

type Part = { id: string; text: string; bold: boolean }

const BULLET = /^\s*[-•]\s+(?<text>.*)$/u
const TOKEN = /(?<token>\*\*[^*]+\*\*|\b[A-Z]{1,4}\d+\b)/gu
const BOLD = /^\*\*(?<inner>.+)\*\*$/u
const CODE = /^[A-Z]{1,4}\d+$/u

function parseBlocks(text: string): Block[] {
  const blocks: Block[] = []
  for (const [n, line] of text.split("\n").entries()) {
    const bullet = BULLET.exec(line)?.groups?.["text"]
    const last = blocks.at(-1)
    if (typeof bullet === "string" && last?.type === "ul") {
      last.items.push({ id: `${n}`, text: bullet })
    } else if (typeof bullet === "string") {
      blocks.push({
        id: `${n}`,
        type: "ul",
        items: [{ id: `${n}`, text: bullet }],
      })
    } else if (line.trim() !== "") {
      blocks.push({ id: `${n}`, type: "p", text: line })
    }
  }
  return blocks
}

function parseParts(text: string): Part[] {
  return text
    .split(TOKEN)
    .filter((part) => part !== "")
    .map((part, n) => {
      const inner = BOLD.exec(part)?.groups?.["inner"]
      return {
        id: `${n}`,
        text: inner ?? part,
        bold: typeof inner === "string",
      }
    })
}

function InlinePart({ part, index }: { part: Part; index: SiteIndex }) {
  const item = CODE.test(part.text) ? resolveItem(index, part.text) : null
  if (item) {
    return (
      <ItemLink itemKey={item.key} className="mx-0.5 inline-flex align-middle">
        <CodeBadge code={itemCode(item)} tone={itemTone(item)} size="sm" />
      </ItemLink>
    )
  }
  return part.bold ? <strong>{part.text}</strong> : part.text
}

function Inline({ text, index }: { text: string; index: SiteIndex }) {
  return parseParts(text).map((part) => (
    <InlinePart key={part.id} part={part} index={index} />
  ))
}

export function AskAnswer({ text, index }: { text: string; index: SiteIndex }) {
  return (
    <div className="flex flex-col gap-2">
      {parseBlocks(text).map((block) =>
        block.type === "p" ? (
          <p key={block.id}>
            <Inline text={block.text} index={index} />
          </p>
        ) : (
          <ul key={block.id} className="flex list-disc flex-col gap-1 pl-5">
            {block.items.map((item) => (
              <li key={item.id}>
                <Inline text={item.text} index={index} />
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}
