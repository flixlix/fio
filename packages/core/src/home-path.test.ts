import { describe, expect, it } from "vite-plus/test"
import { fromHomePath, toHomePath } from "./home-path"

const token = "exampleexampleexample1"

describe("home addresses", () => {
  it.each([
    ["/s/site_0ijvg4k42h", "/home/0ijvg4k42h"],
    ["/s/site_0ijvg4k42h/panel", "/home/0ijvg4k42h/panel"],
    ["/s/site_0ijvg4k42h/b/F7", "/home/0ijvg4k42h/b/F7"],
    ["/edit/site_0ijvg4k42h", "/home/0ijvg4k42h/edit"],
    ["/setup/site_0ijvg4k42h", "/home/0ijvg4k42h/setup"],
    [`/s/${token}`, `/home/${token}`],
    [`/s/${token}/r/kitchen`, `/home/${token}/r/kitchen`],
    ["/s/demo", "/home/demo"],
  ])("shows %s as %s and finds it again", (path, address) => {
    expect(toHomePath(path)).toBe(address)
    expect(fromHomePath(address)).toBe(path)
  })

  it.each([
    "/",
    "/account",
    "/setup",
    "/setup/one",
    "/s/flat",
    "/s/site_",
    "/s/site_demo",
    `/s/site_${token}`,
    "/s/site_site_x",
  ])("leaves %s alone", (path) => {
    expect(toHomePath(path)).toBe(path)
    expect(fromHomePath(path)).toBe(path)
  })

  it("accepts an address that still carries the stored id", () => {
    expect(fromHomePath("/home/site_0ijvg4k42h")).toBe("/s/site_0ijvg4k42h")
  })
})
