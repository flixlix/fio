import { Button } from "@workspace/ui/components/button"
import { toast } from "@workspace/ui/components/toast"
import { RiClipboardLine } from "@remixicon/react"

async function copyList(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast.success("List copied")
  } catch {
    toast.error("Couldn't copy the list.")
  }
}

export function CopyListButton({ text }: { text: string }) {
  return (
    <Button
      variant="outline"
      onClick={() => {
        void copyList(text)
      }}
    >
      <RiClipboardLine data-icon="inline-start" />
      Copy the list as text
    </Button>
  )
}
