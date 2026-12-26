import type { EmailStatus } from "@workspace/auth"
import * as React from "react"
import type { SubmitEvent } from "react"

import { LinkSent } from "@/components/sign-in-parts"
import { EmailStep, LinkStep, PasswordStep } from "@/components/sign-in-steps"
import { CreateStep } from "@/components/sign-in-create-step"
import type { SocialProvider } from "@/lib/sign-in-methods"
import { useSignIn } from "@/lib/use-sign-in"

type Step = "email" | "password" | "link" | "create"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u

function nextStep(found: EmailStatus | null): Step {
  if (found === null) return "password"
  if (found.known) return "password"
  return "create"
}

function useSignInFlow(problem: string | null) {
  const auth = useSignIn()
  const [step, setStep] = React.useState<Step>("email")
  const [unsure, setUnsure] = React.useState(false)
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [name, setName] = React.useState("")
  const [hint, setHint] = React.useState<string | null>(problem)
  const error =
    hint ?? (auth.status.kind === "error" ? auth.status.message : null)

  const handleEmail = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!EMAIL.test(email.trim())) {
      setHint("Enter an email like name@example.com.")
      return
    }
    setHint(null)
    void (async () => {
      const found = await auth.checkEmail(email.trim())
      setUnsure(found === null)
      setStep(nextStep(found))
    })()
  }

  const handlePassword = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    const creating = step === "create"
    void auth.withPassword(
      { email: email.trim(), password, name: name.trim() || email.trim() },
      creating
    )
  }

  return {
    auth,
    step,
    unsure,
    email,
    password,
    name,
    error,
    handlePasswordChange: setPassword,
    handleNameChange: setName,
    handleEmail,
    handlePassword,
    handleEmailChange: (value: string) => {
      setEmail(value)
      setHint(null)
    },
    handleBack: () => {
      setPassword("")
      setStep("email")
    },
    handleCreate: () => {
      setStep("create")
    },
  }
}

export function SignInForm({
  social,
  problem,
}: {
  social: readonly SocialProvider[]
  problem: string | null
}) {
  const flow = useSignInFlow(problem)
  const { auth } = flow
  const busy = auth.status.kind === "busy"
  if (auth.status.kind === "link-sent") {
    return <LinkSent email={auth.status.email} />
  }
  const shared = {
    email: flow.email,
    busy,
    error: flow.error,
    onBack: flow.handleBack,
    onLink: () => {
      void auth.withLink(flow.email.trim())
    },
    onPasskey: () => {
      void auth.withPasskey()
    },
  }
  if (flow.step === "password") {
    return (
      <PasswordStep
        {...shared}
        password={flow.password}
        onPassword={flow.handlePasswordChange}
        onSubmit={flow.handlePassword}
        onCreate={flow.unsure ? flow.handleCreate : null}
      />
    )
  }
  if (flow.step === "link") return <LinkStep {...shared} />
  if (flow.step === "create") {
    return (
      <CreateStep
        {...shared}
        name={flow.name}
        password={flow.password}
        onName={flow.handleNameChange}
        onPassword={flow.handlePasswordChange}
        onSubmit={flow.handlePassword}
      />
    )
  }
  return (
    <EmailStep
      {...shared}
      onEmail={flow.handleEmailChange}
      onSubmit={flow.handleEmail}
      social={social}
      onSocial={(name) => {
        void auth.withSocial(name)
      }}
    />
  )
}
