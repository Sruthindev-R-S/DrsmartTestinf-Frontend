const DEFAULT_API_SERVER_URL = "https://drsmarttesting.onrender.com";

export default {
  async fetch(request, env) {
    const incomingUrl = new URL(request.url);

    if (incomingUrl.pathname === "/api" || incomingUrl.pathname.startsWith("/api/")) {
      const apiOrigin = env?.API_SERVER_URL || DEFAULT_API_SERVER_URL;
      const upstreamPath = incomingUrl.pathname.replace(/^\/api/, "") || "/";
      const upstreamUrl = new URL(`${upstreamPath}${incomingUrl.search}`, apiOrigin);

      const headers = new Headers(request.headers);
      headers.delete("host");

      const init = {
        method: request.method,
        headers,
        redirect: "follow",
      };

      if (request.method !== "GET" && request.method !== "HEAD" && request.body) {
        init.body = request.body;
        init.duplex = "half";
      }

      try {
        const upstreamResponse = await fetch(upstreamUrl.toString(), init);
        return new Response(upstreamResponse.body, {
          status: upstreamResponse.status,
          statusText: upstreamResponse.statusText,
          headers: upstreamResponse.headers,
        });
      } catch {
        return new Response(
          JSON.stringify({ message: "Unable to reach upstream API server." }),
          {
            status: 502,
            headers: { "content-type": "application/json" },
          }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
