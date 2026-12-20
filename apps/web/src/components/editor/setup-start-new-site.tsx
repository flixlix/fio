import * as React from "react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Field, FieldGroup, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { RiArrowRightLine } from "@remixicon/react"

export function NewSiteCard({ onStart }: { onStart: (name: string) => void }) {
  const [name, setName] = React.useState("")
  return (
    <Card>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onStart(name)
        }}
        className="flex flex-col gap-(--card-spacing)"
      >
        <CardHeader>
          <CardTitle>Start a new map</CardTitle>
          <CardDescription>
            Everything stays on this device until a sync is added.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-site-name">
                What do you call this place?
              </FieldLabel>
              <Input
                id="new-site-name"
                className="h-10"
                placeholder="e.g. Lindenweg 12, or Home"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                }}
              />
            </Field>
          </FieldGroup>
        </CardContent>
        <CardFooter>
          <Button type="submit" size="lg" className="w-full sm:w-auto">
            Start setup
            <RiArrowRightLine data-icon="inline-end" />
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
