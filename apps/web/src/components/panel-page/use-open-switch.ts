import { useCallback, useEffect, useRef, useState } from "react"

import { useSelection } from "@/lib/selection"
import { useSite } from "@/lib/site-context"

export function useOpenSwitch() {
  const { index } = useSite()
  const { open, close } = useSelection()
  const [wanted, setWanted] = useState({ id: "" })
  const opened = useRef(wanted)
  const key = index.switches.find((sw) => sw.id === wanted.id)?.key ?? ""
  useEffect(() => {
    if (key === "" || opened.current === wanted) return
    opened.current = wanted
    open(key)
  }, [key, wanted, open])
  return useCallback(
    (id: string | null) => {
      if (id === null) close()
      else setWanted({ id })
    },
    [close]
  )
}
