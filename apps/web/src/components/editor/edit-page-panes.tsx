import { DataCard } from "@/components/editor/data-card"
import type { Tab } from "@/components/editor/edit-page-tabs"
import { Review } from "@/components/editor/review"
import type { IssueTarget } from "@/components/editor/review"

export function TabPane({
  tab,
  onFix,
}: {
  tab: Tab
  onFix: (target: IssueTarget) => void
}) {
  return tab === "missing" ? <Review onFix={onFix} /> : <DataCard />
}
