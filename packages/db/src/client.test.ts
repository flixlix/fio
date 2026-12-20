import { describe, expect, it } from "vite-plus/test"
import { isNeonUrl } from "./client"
import { rowsOf } from "./commit"

describe("database client", () => {
  it("uses the Neon HTTP driver only for Neon hosts", () => {
    const urls = [
      "postgres://u:p@ep-cool-1.eu-central-1.aws.neon.tech/fio",
      "postgres://postgres@127.0.0.1:54329/postgres",
    ]
    expect(urls.map((url) => isNeonUrl(url))).toStrictEqual([true, false])
  })

  it("reads rows from every driver's result shape", () => {
    expect(rowsOf({ rows: [{ a: 1 }] })).toStrictEqual([{ a: 1 }])
    expect(rowsOf([{ a: 1 }])).toStrictEqual([{ a: 1 }])
  })
})
