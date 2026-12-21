import { useLocation, useRouter } from "@tanstack/react-router"
import type { ComponentProps, MouseEvent } from "react"

import { NO_THINGS, useSelection, withItem } from "@/lib/selection"

function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  )
}

export function ItemLink({
  itemKey,
  things = NO_THINGS,
  onClick,
  children,
  ...props
}: ComponentProps<"a"> & { itemKey: string; things?: readonly string[] }) {
  const router = useRouter()
  const { open } = useSelection()
  useLocation({ select: (location) => location.href })
  const { href } = router.buildLocation({
    to: ".",
    search: (prev) => withItem(prev, itemKey, things),
  })

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event)
    if (!isPlainClick(event)) return
    event.preventDefault()
    open(itemKey, things)
  }

  return (
    <a href={href} onClick={handleClick} {...props}>
      {children}
    </a>
  )
}
