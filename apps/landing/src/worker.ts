type Env = { APP_ORIGIN: string }

const temporary = 307

const worker = {
  fetch: (request: Request, env: Env): Response => {
    const url = new URL(request.url)
    const target = new URL(`${url.pathname}${url.search}`, env.APP_ORIGIN)
    return Response.redirect(target.href, temporary)
  },
}

export default worker
