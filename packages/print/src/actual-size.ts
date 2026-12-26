const viewerPreference = "/DisplayDocTitle true"
const actualSize = "/PrintScaling /None".padEnd(viewerPreference.length)

export function askForActualSize(
  pdf: Uint8Array<ArrayBuffer>
): Uint8Array<ArrayBuffer> {
  const at = new TextDecoder("latin1").decode(pdf).indexOf(viewerPreference)
  if (at === -1) throw new Error("The PDF has no viewer preferences")
  const copy = new Uint8Array(pdf)
  copy.set(new TextEncoder().encode(actualSize), at)
  return copy
}
