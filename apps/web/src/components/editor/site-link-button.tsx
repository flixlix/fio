import * as React from "react"
import { Link } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

const setupSearch = { step: "site" } as const

type ButtonRender = Extract<
  NonNullable<React.ComponentProps<typeof Button>["render"]>,
  (...args: never[]) => unknown
>

type SiteLinkButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "render" | "nativeButton"
> & {
  siteId: string
  target: "setup" | "edit"
}

export function SiteLinkButton({
  siteId,
  target,
  ...props
}: SiteLinkButtonProps) {
  const params = React.useMemo(() => ({ siteId }), [siteId])
  const render = React.useCallback(
    (linkProps: Parameters<ButtonRender>[0]) =>
      target === "setup" ? (
        <Link
          {...linkProps}
          to="/setup/$siteId"
          params={params}
          search={setupSearch}
        />
      ) : (
        <Link {...linkProps} to="/edit/$siteId" params={params} />
      ),
    [params, target]
  )
  return <Button {...props} render={render} />
}
