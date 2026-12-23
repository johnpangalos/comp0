import { once } from "node:events";
import { createServer, request } from "node:http";
import { buffer } from "node:stream/consumers";

// The Worker preview revalidates the same bundles for every page. Share the
// built assets between hosts, dropping the whole cache when the run finishes.
export async function preview(base) {
  const assets = new Map();
  const server = createServer((req, res) => {
    const path = req.url;
    const asset = req.method === "GET" && path.startsWith("/assets/") && !req.headers.range;
    if (asset && assets.has(path)) {
      const { headers, body } = assets.get(path);
      res.writeHead(200, headers).end(body);
      return;
    }
    const headers = { ...req.headers, host: base.host };
    if (asset) {
      delete headers["if-none-match"];
      delete headers["if-modified-since"];
      delete headers["accept-encoding"];
    }
    const upstream = request(base, { path, headers, method: req.method }, async (reply) => {
      if (!asset || reply.statusCode !== 200) {
        res.writeHead(reply.statusCode, reply.headers);
        reply.pipe(res);
        return;
      }
      try {
        const body = await buffer(reply);
        const headers = { ...reply.headers, "cache-control": "public, max-age=3600, immutable" };
        assets.set(path, { headers, body });
        res.writeHead(200, headers).end(body);
      } catch {
        res.writeHead(502).end();
      }
    });
    upstream.on("error", () => res.writeHead(502).end());
    req.pipe(upstream);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}
