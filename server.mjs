import http from "node:http"
import fs from "node:fs"
const reading = fs.readFileSync(new URL("./reading.json", import.meta.url))
const sites = new Map()
let failNext = process.argv.includes("--fail-first")
http.createServer(async (req, res) => {
  const chunks = []
  for await (const c of req) chunks.push(c)
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : {}
  const send = (status, data, headers = {}) => { res.writeHead(status, { "content-type": "application/json", ...headers }); res.end(data === undefined ? "" : typeof data === "string" || Buffer.isBuffer(data) ? data : JSON.stringify(data)) }
  const path = req.url.split("?")[0]
  console.log(req.method, path, Buffer.concat(chunks).length)
  if (path.endsWith("/sign-in/email-otp")) return body.otp === "123456" ? send(200, { token: "raw", user: { email: body.email, name: "" } }, { "set-auth-token": "signed-token" }) : send(400, { code: "INVALID_OTP", message: "Invalid OTP" })
  if (path.startsWith("/api/auth")) return send(200, { success: true })
  if (req.headers.authorization !== "Bearer signed-token") return send(401, { error: "Sign in first" })
  if (path.endsWith("/panel-readings")) {
    const p = body.photos[0]
    console.log("photos", body.photos.length, p.width, p.height, p.data.length)
    fs.writeFileSync("/tmp/fio-received.jpg", Buffer.from(p.data, "base64"))
    await new Promise((r) => setTimeout(r, 6000))
    if (failNext) { failNext = false; return send(503, { error: "Reading photos isn’t turned on yet. Fill in the rows by hand for now." }) }
    return send(200, reading)
  }
  const id = path.split("/")[4]
  if (req.method === "GET" && !id) return send(200, [...sites.values()].map((s) => ({ id: s.id, name: s.name, version: s.version, updatedAt: s.updatedAt, role: "owner" })))
  if (path.endsWith("/share-links")) return send(200, [])
  if (req.method === "GET") return sites.has(id) ? send(200, sites.get(id)) : send(404, { error: "Site not found" })
  if (req.method === "POST") { sites.set(body.id, { ...body, version: 1 }); return send(201, sites.get(body.id)) }
  if (req.method === "PUT") { sites.set(id, { ...body, version: (sites.get(id)?.version ?? 0) + 1 }); return send(200, sites.get(id)) }
  return send(204)
}).listen(8787, "127.0.0.1")
