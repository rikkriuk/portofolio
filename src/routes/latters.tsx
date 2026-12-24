import { useNavigate } from "react-router";
import type { Route } from "./+types/latters";
import LettersScreen from "../screens/letters/LettersScreen";

export const headers: Route.HeadersFunction = () => ({
  "X-Robots-Tag": "noindex, nofollow",
  "Cache-Control": "no-store, no-cache, must-revalidate",
});

export const meta: Route.MetaFunction = () => [
  { title: "Surat" },
  { name: "title", content: "Surat" },
  { name: "description", content: "" },
  { name: "robots", content: "noindex, nofollow" },
];

export default function LattersRoute() {
  const navigate = useNavigate();
  return <LettersScreen onBack={() => navigate("/")} />;
}
