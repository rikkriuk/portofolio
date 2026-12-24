function readProcessEnv(name: string): string | undefined {
  if (typeof process === "undefined" || !process.env) return undefined;
  return process.env[name];
}

export function resolveApiBase(): string {
  const viteConfigured = (
    import.meta.env.VITE_API_URL as string | undefined
  )?.trim();
  if (viteConfigured) return viteConfigured.replace(/\/$/, "");

  const serverConfigured = (
    readProcessEnv("VITE_API_URL") || readProcessEnv("API_URL")
  )?.trim();
  if (serverConfigured) return serverConfigured.replace(/\/$/, "");

  if (typeof window !== "undefined") {
    const { hostname } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return "http://localhost:3002";
    }
    return "";
  }

  if (readProcessEnv("NODE_ENV") !== "production") {
    return "http://127.0.0.1:3002";
  }

  return "";
}
