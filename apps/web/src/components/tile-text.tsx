import type { TileWords } from "@/lib/switch-names"

export function TileText({ words: { where, what } }: { words: TileWords }) {
  if (where === "") return what
  return (
    <>
      <span className="font-medium text-foreground in-data-faded:font-normal in-data-faded:text-inherit">
        {where}
      </span>{" "}
      {what}
    </>
  )
}
