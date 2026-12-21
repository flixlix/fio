import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"

import "./styles.css"
import { Landing } from "./landing"

const root = document.querySelector("#root")
const app = (
  <StrictMode>
    <Landing />
  </StrictMode>
)

if (root === null) throw new Error("Missing #root")
if (root.hasChildNodes()) hydrateRoot(root, app)
else createRoot(root).render(app)
