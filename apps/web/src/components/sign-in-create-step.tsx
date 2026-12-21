import { FieldError } from "@workspace/ui/components/field"
import type { SubmitEvent } from "react"
import {
  EmailChip,
  StepHeading,
  SubmitButton,
  TextField,
} from "@/components/sign-in-parts"
import { STEP_IN } from "@/lib/motion"
import type { StepProps } from "./sign-in-steps"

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
