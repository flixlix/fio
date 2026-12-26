import type { Command } from "./command"
import { schema, validate } from "./cmd-check"
import { apply } from "./cmd-edit"
import { search, which } from "./cmd-query"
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
  which,
  search,
  validate,
  schema,
  storage,
]
