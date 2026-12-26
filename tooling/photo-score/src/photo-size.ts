type PhotoSize = { width: number; height: number }

const block = 28
const longestEdge = 2576
const mostBlocks = 4784

export function fitsClaude({ width, height }: PhotoSize): boolean {
  const across = Math.ceil(width / block)
  const down = Math.ceil(height / block)
  return (
    Math.max(across, down) * block <= longestEdge && across * down <= mostBlocks
  )
}

export function fittedSize({ width, height }: PhotoSize): PhotoSize {
  const longest = Math.max(width, height)
  for (let edge = longest; edge > 1; edge--) {
    const size = {
      width: Math.max(1, Math.round((width * edge) / longest)),
      height: Math.max(1, Math.round((height * edge) / longest)),
    }
    if (fitsClaude(size)) return size
  }
  return { width: 1, height: 1 }
}
