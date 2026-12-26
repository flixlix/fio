import { joinWords } from "./join-words"
import type { ThingView } from "./site-types"
import { capitalize, normalizeText } from "./text"

const WORD = /[\p{L}\p{M}\p{N}'’]+/gu
const BEFORE_REST = /^[\s\-–—:·|.]+/u
const AFTER_REST = /[\s\-–—:·|,(]+$/u
const IN_THE = /\s(?:in(?: the| der| dem)?|im)$/iu
const LOWERCASE_WORD = /^\p{Ll}+(?![\p{L}\p{N}])/u

const LINKING_WORDS = new Set(
  "and or of to from near next by behind above below under over outside inside beside between for with without at on in the und oder von vom zu zum zur vor hinter uber unter neben bei beim fur mit ohne am an auf aus der die das dem den".split(
    " "
  )
)

type Word = { text: string; start: number; end: number }

function wordsOf(text: string): Word[] {
  return [...text.matchAll(WORD)].map((m) => ({
    text: normalizeText(m[0]).replaceAll("'", ""),
    start: m.index,
    end: m.index + m[0].length,
  }))
}

function spanOf(words: readonly Word[], room: readonly Word[]) {
  const [first] = words
  const last = words.at(-1)
  const same =
    words.length === room.length &&
    words.every((word, i) => word.text === room[i]?.text)
  return same && first && last ? { start: first.start, end: last.end } : null
}

function links(word: Word | undefined) {
  return !word || LINKING_WORDS.has(word.text)
}

function afterRoom(name: string, words: Word[], room: Word[]) {
  const span = spanOf(words.slice(0, room.length), room)
  if (!span) return ""
  const rest = name.slice(span.end).replace(BEFORE_REST, "")
  return /^\p{L}/u.test(rest) && !links(wordsOf(rest)[0]) ? rest : ""
}

function beforeRoom(name: string, words: Word[], room: Word[]) {
  const span = spanOf(words.slice(-room.length), room)
  if (!span) return ""
  const before = name.slice(0, span.start)
  const closing = before.endsWith("(") ? ")" : ""
  if (name.slice(span.end).trim() !== closing) return ""
  const rest = before
    .replace(AFTER_REST, "")
    .replace(IN_THE, "")
    .replace(AFTER_REST, "")
  return /[\p{L}\p{N})]$/u.test(rest) && !links(wordsOf(rest).at(-1))
    ? rest
    : ""
}

export function shortThingName(name: string, room: string): string {
  const roomWords = wordsOf(room)
  const words = wordsOf(name)
  if (roomWords.length === 0 || words.length <= roomWords.length) return name
  const rest =
    afterRoom(name, words, roomWords) || beforeRoom(name, words, roomWords)
  if (rest === "") return name
  return LOWERCASE_WORD.test(rest) ? capitalize(rest) : rest
}

export type NamedThing = { thing: ThingView; name: string }
export type RoomThings = {
  roomId: string | null
  room: string
  things: NamedThing[]
}

function withShortNames(things: readonly ThingView[]): NamedThing[] {
  const short = things.map((thing) => shortThingName(thing.name, thing.room))
  return things.map((thing, i) => {
    const name = short[i] ?? thing.name
    const clashes = things.some(
      (other, j) => short[j] === name && other.name !== thing.name
    )
    return { thing, name: clashes ? thing.name : name }
  })
}

export function thingsByRoom(things: readonly ThingView[]): RoomThings[] {
  const rooms = new Map<string, ThingView[]>()
  for (const thing of things) {
    const id = thing.room === "" ? "" : (thing.roomId ?? "")
    rooms.set(id, [...(rooms.get(id) ?? []), thing])
  }
  const groups = [...rooms].map(([id, list]) => ({
    roomId: id === "" ? null : id,
    room: list[0]?.room ?? "",
    things: withShortNames(list),
  }))
  return [
    ...groups.filter((group) => group.roomId !== null),
    ...groups.filter((group) => group.roomId === null),
  ]
}

export function whereAndWhat(things: readonly ThingView[]): {
  where: string
  what: string
} {
  const groups = thingsByRoom(things)
  const [first] = groups
  if (first && groups.length === 1) {
    return {
      where: first.room,
      what: joinWords(first.things.map(({ name }) => name)),
    }
  }
  const unplaced = groups.find((group) => group.roomId === null)
  return {
    where: joinWords(groups.flatMap(({ room }) => (room === "" ? [] : [room]))),
    what: joinWords(unplaced?.things.map(({ name }) => name) ?? []),
  }
}
