import type { Command } from "./command"
import { schema, validate } from "./cmd-check"
import { apply, propose } from "./cmd-edit"
import { ask, port, search, which } from "./cmd-query"
import { create, list, remove, show } from "./cmd-sites"
import { exportCommand, importCommand, seed, storage } from "./cmd-transfer"

export const commands: readonly Command[] = [
  list,
  show,
  create,
  seed,
  importCommand,
  exportCommand,
  remove,
  apply,
  propose,
  which,
  port,
  search,
  ask,
  validate,
  schema,
  storage,
]

export function findCommand(name: string) {
  return commands.find((c) => c.name === name) ?? null
}
