import { Link, createFileRoute } from "@tanstack/react-router"

import { ContactEmail, LegalPage, LegalSection } from "@/components/legal-page"

export const Route = createFileRoute("/terms")({
  head: () => ({ meta: [{ title: "Terms · fio" }] }),
  component: Terms,
})

function Terms() {
  return (
    <LegalPage
      title="Terms of use"
      intro="fio is free. Using it means you agree to these terms."
    >
      <LegalSection title="fio is a help, not a safety device">
        <p>
          <strong>
            Labels in fio show what someone typed. They can be wrong.
          </strong>{" "}
          Before you touch any wiring, switch off the breaker and check with a
          voltage tester that the circuit is dead. Work on fixed wiring belongs
          to a qualified electrician.
        </p>
      </LegalSection>

      <LegalSection title="Your account and your homes">
        <ul>
          <li>Keep your sign-in details to yourself.</li>
          <li>
            Your homes are yours. fio only uses them to run the service for you.
          </li>
          <li>
            You decide who sees a home. Anyone with a share link can read it.
          </li>
          <li>
            Don&apos;t use fio to break the law, attack the service or store
            other people&apos;s personal data without their consent.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="The service">
        <p>
          fio is offered as it is, with no promise that it is always available
          or free of mistakes. Features can change or end. If fio shuts down,
          you get at least 30 days&apos; notice to download your homes.
        </p>
        <p>
          fio may suspend accounts that break these terms. You can stop at any
          time and delete your account on the{" "}
          <Link to="/account">account page</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Liability">
        <p>
          fio is not liable for damage caused by wrong or missing labels, or by
          relying on them. Nothing here limits liability that the law does not
          allow to be limited, such as for intent, gross negligence or injury.
        </p>
      </LegalSection>

      <LegalSection title="Law">
        <p>
          Portuguese law applies. If you live in the EU, you keep the protection
          of your own country&apos;s consumer law and can go to court there.
        </p>
        <p>
          Questions: <ContactEmail />
        </p>
      </LegalSection>
    </LegalPage>
  )
}
