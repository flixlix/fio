import { writeFileSync } from "node:fs"
import { StrictMode } from "react"
import { renderToString } from "react-dom/server"

import { Landing } from "./landing"

const html = renderToString(
  <StrictMode>
    <Landing />
  </StrictMode>
)

writeFileSync(new URL("landing.html", import.meta.url), html)
