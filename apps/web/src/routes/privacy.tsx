import { Link, createFileRoute } from "@tanstack/react-router"

import { ContactEmail, LegalPage, LegalSection } from "@/components/legal-page"
import { legal } from "@/lib/legal"

export const Route = createFileRoute("/privacy")({
  head: () => ({ meta: [{ title: "Privacy · fio" }] }),
  component: Privacy,
})

const processors = [
  {
    name: "Cloudflare",
    role: "runs the app and the website, and stores the nightly backups in the EU",
  },
  { name: "Neon", role: "hosts the database in Frankfurt, Germany" },
  { name: "Resend", role: "sends sign-in and account emails, from Ireland" },
  {
    name: "Sentry",
    role: "records errors so they can be fixed; it can see the page and request that failed",
  },
  {
    name: "Anthropic",
    role: "reads the photo of your panel or translates your labels, only when you choose to",
  },
  {
    name: "OneDollarStats",
    role: "counts page views and a few actions, without cookies and without personal data",
  },
]

function AccountData() {
  return (
    <LegalSection title="With an account">
      <p>When you sign in, fio stores:</p>
      <ul>
        <li>
          <strong>Your email address</strong>, to sign you in and to send you
          sign-in links and account emails.
        </li>
        <li>
          <strong>Your sign-in details</strong>: passkeys (a public key only,
          never your fingerprint or face), a hashed password if you set one, or
          your name and account ID from Google or Apple if you use them.
        </li>
        <li>
          <strong>Your homes</strong>: panels, switches, rooms and things, your
          electrician&apos;s number if you save one, plus who you share each
          home with.
        </li>
        <li>
          <strong>Sessions</strong>: the IP address and browser of each
          signed-in device, to keep you signed in and to stop abuse.
        </li>
      </ul>
      <p>
        The legal basis is the contract between us: fio can&apos;t sync your
        homes without this. Security logs and rate limits rely on our legitimate
        interest in keeping fio safe.
      </p>
    </LegalSection>
  )
}

function Processors() {
  return (
    <LegalSection title="Who processes your data">
      <p>These services work for fio and only use your data to do so:</p>
      <ul>
        {processors.map((p) => (
          <li key={p.name}>
            <strong>{p.name}</strong> {p.role}.
          </li>
        ))}
      </ul>
      <p>
        If you choose to sign in with Google or Apple, they confirm who you are
        and learn that you use fio. They never see your homes, and what they do
        with that is covered by their own privacy policies.
      </p>
      <p>
        Anthropic, Cloudflare and Sentry are US companies. Transfers to them
        rely on the EU-US Data Privacy Framework and the EU standard contractual
        clauses.
      </p>
    </LegalSection>
  )
}

function Rights() {
  return (
    <LegalSection title="Your rights">
      <p>
        You can see, correct, export and delete your data. Download a home from
        the editor, and delete your account on the{" "}
        <Link to="/account">account page</Link>. That deletes every home only
        you are on; homes you share stay with the other members. For anything
        else, write to <ContactEmail />.
      </p>
      <p>
        You can also object to processing or complain to a data protection
        authority. In Portugal that is the CNPD (cnpd.pt).
      </p>
    </LegalSection>
  )
}

function Privacy() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="fio keeps as little about you as it can. Without an account, your homes never leave your device."
    >
      <LegalSection title="Who is responsible">
        <p>
          {legal.owner} runs fio and is responsible for your data. Write to{" "}
          <ContactEmail /> about anything on this page. More in the{" "}
          <Link to="/legal">legal notice</Link>.
        </p>
      </LegalSection>

      <LegalSection title="Without an account">
        <p>
          The homes you set up are saved in your browser only. fio&apos;s
          servers never receive them. Clearing your browser data deletes them.
        </p>
      </LegalSection>

      <AccountData />
      <LegalSection title="Photos of your panel">
        <p>
          On iPhone you can set up a panel from a photo. fio sends the photo to
          Anthropic once, where its Claude model reads the rows, switches and
          labels. fio doesn&apos;t keep the photo; only what you save after
          checking it becomes part of your home. Anthropic doesn&apos;t train
          its models on it. fio counts how many photos you read each month, to
          limit the cost. Avoid people and papers in the picture.
        </p>
      </LegalSection>
      <LegalSection title="Translated labels">
        <p>
          On iPhone you can translate your labels. fio sends the labels, and
          nothing else from your home, to Anthropic, where its Claude model
          translates them. They aren&apos;t used to train its models. fio counts
          how often you translate each month, to limit the cost.
        </p>
      </LegalSection>
      <LegalSection title="Share links">
        <p>
          Anyone with a share link can read that home without signing in. Delete
          the link in the editor to stop it working.
        </p>
      </LegalSection>

      <LegalSection title="Cookies and storage">
        <p>
          fio uses one cookie to keep you signed in, and your browser&apos;s
          storage to save your homes. Both are needed for fio to work, so there
          is no cookie banner. There are no ads and no tracking across sites.
        </p>
      </LegalSection>

      <Processors />
      <LegalSection title="How long we keep it">
        <ul>
          <li>Your account and homes: until you delete them.</li>
          <li>Backups: 30 days, then they are deleted.</li>
          <li>Sign-in links: 5 minutes. Sessions: 7 days without use.</li>
          <li>
            Photos of your panel: not kept by fio, up to 30 days by Anthropic.
          </li>
          <li>Labels sent to be translated: up to 30 days by Anthropic.</li>
          <li>
            The monthly counts of photos read and translations: until you delete
            your account.
          </li>
          <li>Error reports and server logs: up to 30 days.</li>
        </ul>
      </LegalSection>

      <Rights />
      <LegalSection title="Changes">
        <p>
          If this page changes in a way that matters, signed-in users get an
          email before it applies.
        </p>
      </LegalSection>
    </LegalPage>
  )
}
