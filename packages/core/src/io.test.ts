import { describe, expect, it } from "vite-plus/test"
import { exportSite, importSite } from "./io"
import { siteIssues } from "./issues"
import { createSeedSite } from "./seed"
import { must } from "./testing"

const prototypeExport = {
  site: {
    name: "Proto",
    portCount: 8,
    floors: [{ name: "EG", rooms: ["Küche"] }],
  },
  modules: [
    {
      id: "a",
      code: "FI1",
      type: "rcd",
      row: 1,
      pos: 0,
      units: 2,
      rcd: null,
      points: [],
    },
    {
      id: "b",
      code: "F1",
      type: "breaker",
      rating: "B16",
      label: "Küche",
      row: 1,
      pos: 1,
      units: 1,
      rcd: "a",
      points: [
        { room: "Küche", name: "Steckdosen", kind: "socket" },
        { room: "Garage", name: "Licht", kind: "light" },
      ],
    },
  ],
  ports: [{ n: 3, room: "Küche", jack: "A", device: "", poe: false }],
}

describe("io", () => {
  it("round-trips the fio export", () => {
    const site = createSeedSite()
    expect(importSite(exportSite(site))).toStrictEqual(site)
  })

  it("imports the prototype format", () => {
    const site = importSite(JSON.stringify(prototypeExport))
    const panel = must(site.panels[0])
    expect(panel.switches.map((m) => m.code)).toStrictEqual(["FI1", "F1"])
    expect(panel.switches[1]?.rcdId).toBe(panel.switches[0]?.id)
    expect(site.floors.map((f) => f.name)).toStrictEqual(["EG", "Other rooms"])
    expect(site.cabinets[0]?.portCount).toBe(8)
    expect(siteIssues(site).filter((i) => i.level === "error")).toStrictEqual(
      []
    )
  })

  it("rejects garbage", () => {
    const empty = JSON.stringify({ format: "fio.site", site: {} })
    expect(() => importSite("nope")).toThrow("not valid JSON")
    expect(() => importSite(empty)).toThrow("not a valid fio site")
  })
})
