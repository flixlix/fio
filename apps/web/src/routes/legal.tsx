import { createFileRoute } from "@tanstack/react-router"

import { ContactEmail, LegalPage, LegalSection } from "@/components/legal-page"
import { legal } from "@/lib/legal"

export const Route = createFileRoute("/legal")({
  head: () => ({ meta: [{ title: "Legal notice · fio" }] }),
  component: LegalNotice,
})

function LegalNotice() {
  return (
    <LegalPage
      title="Legal notice"
      intro="fio is a side project run by one person, not a company."
    >
      <LegalSection title="Provider">
        <p>
          {legal.owner}, {legal.country}
        </p>
        <p>
          Email: <ContactEmail />
        </p>
        <p>
          fio is free, has no ads and sells nothing. Write to the address above
          for anything about fio, including legal requests.
        </p>
      </LegalSection>

      <LegalSection title="Disputes">
        <p>
          fio is free and sells nothing, so it does not take part in consumer
          dispute resolution.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
