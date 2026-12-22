import { RiMenuLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import { useSidebar } from "@workspace/ui/components/sidebar"

export function MenuButton() {
  const { toggleSidebar } = useSidebar()
  return (
    <Button
      variant="ghost"
      size="lg"
      className="-mr-3 h-11 lg:hidden"
      onClick={toggleSidebar}
    >
      <RiMenuLine data-icon="inline-start" />
      Menu
    </Button>
  )
}
