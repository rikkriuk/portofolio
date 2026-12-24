export function loader() {
  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "public, max-age=3600",
    },
  });
}
