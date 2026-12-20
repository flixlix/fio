import { slugify } from "@/lib/hooks"

export function exportFilename(name: string) {
  return `${slugify(name)}.fio.json`
}
