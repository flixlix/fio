import { RiKey2Line, RiMailSendLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import * as React from "react"

import { useSignIn } from "@/lib/use-sign-in"

function TextField({
  id,
  label,
  type = "text",
  value,
  autoComplete,
  onChange,
}: {
  id: string
  label: string
  type?: string
  value: string
  autoComplete: string
  onChange: (value: string) => void
}) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        id={id}
        type={type}
        className="h-11"
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => {
          onChange(event.target.value)
        }}
      />
    </Field>
  )
}

function OtherWays({
  email,
  busy,
  onLink,
  onPasskey,
}: {
  email: string
  busy: boolean
  onLink: () => void
  onPasskey: () => void
}) {
  return (
    <>
      <FieldSeparator>or</FieldSeparator>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-11"
        disabled={busy || email === ""}
        onClick={onLink}
      >
        <RiMailSendLine data-icon="inline-start" />
        Email me a sign-in link
      </Button>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="h-11"
        disabled={busy}
        onClick={onPasskey}
      >
        <RiKey2Line data-icon="inline-start" />
        Use a passkey
      </Button>
    </>
  )
}

function FormHeading({ creating }: { creating: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        {creating ? "Create your account" : "Sign in to sync"}
      </h1>
      <p className="text-sm text-balance text-muted-foreground">
        Your sites are saved to your account and work on every device, even
        without signal once opened.
      </p>
    </div>
  )
}

function ModeSwitch({
  creating,
  onToggle,
}: {
  creating: boolean
  onToggle: () => void
}) {
  return (
    <FieldDescription className="text-center">
      <button
        type="button"
        className="underline underline-offset-4"
        onClick={onToggle}
      >
        {creating ? "I already have an account" : "Create an account"}
      </button>
    </FieldDescription>
  )
}

export function SignInForm() {
  const { status, withPassword, withLink, withPasskey } = useSignIn()
  const [creating, setCreating] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [name, setName] = React.useState("")
  const busy = status.kind === "busy"

  if (status.kind === "link-sent") {
    return (
      <div className="flex flex-col items-center gap-1 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Check your email
        </h1>
        <p className="text-sm text-balance text-muted-foreground">
          We sent a sign-in link to {status.email}. Open it on this device.
        </p>
      </div>
    )
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        void withPassword({ email, password, name: name || email }, creating)
      }}
    >
      <FieldGroup>
        <FormHeading creating={creating} />
        {creating && (
          <TextField
            id="sign-in-name"
            label="Your name"
            value={name}
            autoComplete="name"
            onChange={setName}
          />
        )}
        <TextField
          id="sign-in-email"
          label="Email"
          type="email"
          value={email}
          autoComplete="email webauthn"
          onChange={setEmail}
        />
        <TextField
          id="sign-in-password"
          label="Password"
          type="password"
          value={password}
          autoComplete={creating ? "new-password" : "current-password"}
          onChange={setPassword}
        />
        {status.kind === "error" && <FieldError>{status.message}</FieldError>}
        <Button type="submit" size="lg" className="h-11" disabled={busy}>
          {creating ? "Create account" : "Sign in"}
        </Button>
        <ModeSwitch
          creating={creating}
          onToggle={() => {
            setCreating(!creating)
          }}
        />
        <OtherWays
          email={email}
          busy={busy}
          onLink={() => {
            void withLink(email)
          }}
          onPasskey={() => {
            void withPasskey()
          }}
        />
      </FieldGroup>
    </form>
  )
}
