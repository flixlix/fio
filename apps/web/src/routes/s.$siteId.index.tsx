import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { Results } from "@/components/find-results"
import { FindSearchField } from "@/components/find-search-field"
import { FindStart } from "@/components/find-start"
import { useSite } from "@/lib/site-context"

type FindSearch = { q?: string }

export const Route = createFileRoute("/s/$siteId/")({
  validateSearch: (search: Record<string, unknown>): FindSearch => {
    const { q } = search
    return typeof q === "string" && q !== "" ? { q } : {}
  },
  component: FindPage,
})

function FindPage() {
  const { index } = useSite()
  const query = Route.useSearch().q ?? ""
  const navigate = useNavigate({ from: Route.fullPath })

  const setQuery = (value: string) => {
    void navigate({
      search: ({ q: _previous, ...rest }) =>
        value === "" ? rest : { ...rest, q: value },
      replace: true,
      resetScroll: false,
    })
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 pt-4 lg:gap-6 lg:px-8 lg:pt-10">
      <h1 className="text-3xl leading-tight font-semibold tracking-tight text-balance lg:text-4xl">
        {index.name}
      </h1>
      <FindSearchField query={query} onQuery={setQuery} />
      {query.trim() === "" ? <FindStart /> : <Results query={query} />}
    </div>
  )
}
