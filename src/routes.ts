import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("letters", "routes/letters.tsx"),
  route(".well-known/*", "routes/well-known.ts"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
