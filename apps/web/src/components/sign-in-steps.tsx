import { RiKey2Line, RiMailSendLine } from "@remixicon/react"
import { Button } from "@workspace/ui/components/button"
import { FieldError, FieldSeparator } from "@workspace/ui/components/field"
import type { SubmitEvent } from "react"

import {
  EmailChip,
  StepHeading,
  SubmitButton,
  TextButton,
  TextField,
} from "@/components/sign-in-parts"
import { STEP_IN } from "@/lib/motion"

export type StepProps = {
  email: string
  busy: boolean
  error: string | null
  onBack: () => void
  onLink: () => void
  onPasskey: () => void
}

function PasskeyButton({
  busy,
  onPasskey,
}: {
  busy: boolean
  onPasskey: () => void
}) {
  return (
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
  )
}

export function EmailStep({
  email,
  busy,
  error,
  onEmail,
  onSubmit,
  onPasskey,
}: Omit<StepProps, "onBack" | "onLink"> & {
  onEmail: (email: string) => void
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void
}) {
  return (
    <form className={`${STEP_IN} flex flex-col gap-6`} onSubmit={onSubmit}>
      <StepHeading title="Sign in or create an account">
        Enter your email. If you&apos;re new, we&apos;ll set you up.
      </StepHeading>
      <div className="flex flex-col gap-2">
        <TextField
          id="sign-in-email"
          label="Email"
          type="email"
          value={email}
          autoComplete="email webauthn"
          focusOnShow
          onChange={onEmail}
        />
        {error !== null && <FieldError>{error}</FieldError>}
      </div>
      <div className="flex flex-col gap-3">
        <SubmitButton busy={busy}>Continue</SubmitButton>
        <FieldSeparator>or</FieldSeparator>
        <PasskeyButton busy={busy} onPasskey={onPasskey} />
      </div>
    </form>
  )
}

export function PasswordStep({
  email,
  busy,
  error,
  password,
  onPassword,
  onSubmit,
  onBack,
  onLink,
  onCreate,
}: Omit<StepProps, "onPasskey"> & {
  password: string
  onPassword: (password: string) => void
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void
  onCreate: (() => void) | null
}) {
  return (
    <form className={`${STEP_IN} flex flex-col gap-6`} onSubmit={onSubmit}>
      <EmailChip email={email} onBack={onBack} />
      <StepHeading title="Welcome back">
        Enter your password to sign in.
      </StepHeading>
      <div className="flex flex-col gap-2">
        <TextField
          id="sign-in-password"
          label="Password"
          type="password"
          value={password}
          autoComplete="current-password"
          focusOnShow
          onChange={onPassword}
        />
        {error !== null && <FieldError>{error}</FieldError>}
        <div className="flex justify-end">
          <TextButton disabled={busy} onClick={onLink}>
            Email me a link instead
          </TextButton>
        </div>
      </div>
      <SubmitButton busy={busy}>Sign in</SubmitButton>
      {onCreate && (
        <p className="text-center text-sm text-muted-foreground">
          New here?{" "}
          <TextButton onClick={onCreate}>Create an account</TextButton>
        </p>
      )}
    </form>
  )
}

export function LinkStep({
  email,
  busy,
  error,
  onBack,
  onLink,
  onPasskey,
}: StepProps) {
  return (
    <div className={`${STEP_IN} flex flex-col gap-6`}>
      <EmailChip email={email} onBack={onBack} />
      <StepHeading title="Welcome back">
        This account signs in with an email link or a passkey.
      </StepHeading>
      {error !== null && <FieldError>{error}</FieldError>}
      <div className="flex flex-col gap-3">
        <Button
          type="button"
          size="lg"
          className="h-11"
          disabled={busy}
          onClick={onLink}
        >
          <RiMailSendLine data-icon="inline-start" />
          Email me a sign-in link
        </Button>
        <PasskeyButton busy={busy} onPasskey={onPasskey} />
      </div>
    </div>
  )
}

export function CreateStep({
  email,
  busy,
  error,
  name,
  password,
  onName,
  onPassword,
  onSubmit,
  onBack,
}: Omit<StepProps, "onLink" | "onPasskey"> & {
  name: string
  password: string
  onName: (name: string) => void
  onPassword: (password: string) => void
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void
}) {
  return (
    <form className={`${STEP_IN} flex flex-col gap-6`} onSubmit={onSubmit}>
      <EmailChip email={email} onBack={onBack} />
      <StepHeading title="Create your account">
        There&apos;s no account for this email yet. Your sites will sync to
        every device and still open without signal.
      </StepHeading>
      <div className="flex flex-col gap-4">
        <TextField
          id="sign-in-name"
          label="Your name"
          value={name}
          autoComplete="name"
          focusOnShow
          onChange={onName}
        />
        <TextField
          id="sign-in-new-password"
          label="Password"
          type="password"
          value={password}
          autoComplete="new-password"
          onChange={onPassword}
        />
        {error !== null && <FieldError>{error}</FieldError>}
      </div>
      <SubmitButton busy={busy}>Create account</SubmitButton>
    </form>
  )
}
