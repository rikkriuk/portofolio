import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import { resolveApiBase } from "../content/apiBase";
import { fetchPublicPortfolioPayload } from "../content/portfolioFetcher";
import { PortfolioContentProvider } from "../content/PortfolioContentProvider";
import type { PortfolioPublicPayload } from "../content/PortfolioContentContext";
import PortfolioShell from "../screens/home/PortfolioShell";

const SITE_URL = "https://rikkriuk.dev/";
const DEFAULT_TITLE = "Riki Ridwan — Fullstack Software Developer";
const DEFAULT_DESCRIPTION =
  "Portofolio interaktif Riki Ridwan (RIKKRIUK.DEV) — Fullstack Software Developer dengan ~2 tahun pengalaman membangun 10+ aplikasi web & shared library menggunakan React, Remix SSR, Next.js, NestJS, TypeScript, Tailwind CSS, dan PostgreSQL.";
const OG_DESCRIPTION =
  "Portofolio interaktif Riki Ridwan — Fullstack Software Developer membangun 10+ aplikasi web & shared library (React, Remix SSR, NestJS, PostgreSQL) lengkap dengan proyek, pengalaman, sertifikat, dan CV.";
const TWITTER_DESCRIPTION =
  "Portofolio interaktif Riki Ridwan — Fullstack Software Developer membangun 10+ aplikasi web & shared library skala produksi.";

export async function loader() {
  const apiBase = resolveApiBase();
  if (!apiBase) {
    return {
      cms: null as PortfolioPublicPayload | null,
      error: "VITE_API_URL belum dikonfigurasi.",
    };
  }

  try {
    const cms = await fetchPublicPortfolioPayload(
      apiBase,
      AbortSignal.timeout(8000),
    );
    return {
      cms,
      error: null as string | null,
    };
  } catch (err) {
    return {
      cms: null as PortfolioPublicPayload | null,
      error:
        err instanceof Error
          ? err.message
          : "Gagal memuat konten portofolio dari server.",
    };
  }
}

export const meta: Route.MetaFunction = () => [
  { title: DEFAULT_TITLE },
  { name: "title", content: DEFAULT_TITLE },
  { name: "description", content: DEFAULT_DESCRIPTION },
  {
    name: "keywords",
    content:
      "Riki Ridwan, RIKKRIUK, RIKKRIUK.DEV, Fullstack Software Developer, Frontend Developer, Backend Developer, React Developer, NestJS, Remix SSR, Next.js, TypeScript, PostgreSQL, Cianjur, Portofolio Developer",
  },
  { name: "author", content: "Riki Ridwan" },
  { name: "creator", content: "Riki Ridwan" },
  { name: "publisher", content: "Riki Ridwan" },
  { name: "application-name", content: "RIKKRIUK.DEV" },
  {
    name: "robots",
    content:
      "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
  },
  { tagName: "link", rel: "canonical", href: SITE_URL },
  { property: "og:type", content: "website" },
  { property: "og:site_name", content: "RIKKRIUK.DEV" },
  { property: "og:locale", content: "id_ID" },
  { property: "og:locale:alternate", content: "en_US" },
  { property: "og:url", content: SITE_URL },
  { property: "og:title", content: DEFAULT_TITLE },
  { property: "og:description", content: OG_DESCRIPTION },
  { property: "og:image", content: `${SITE_URL}og-image.png` },
  { property: "og:image:secure_url", content: `${SITE_URL}og-image.png` },
  { property: "og:image:type", content: "image/png" },
  { property: "og:image:width", content: "1200" },
  { property: "og:image:height", content: "630" },
  {
    property: "og:image:alt",
    content:
      "RIKKRIUK.DEV — Portofolio Riki Ridwan Fullstack Software Developer bersama karakter 3D Mini Riki",
  },
  { name: "twitter:card", content: "summary_large_image" },
  { name: "twitter:url", content: SITE_URL },
  { name: "twitter:title", content: DEFAULT_TITLE },
  { name: "twitter:description", content: TWITTER_DESCRIPTION },
  { name: "twitter:image", content: `${SITE_URL}og-image.png` },
  {
    name: "twitter:image:alt",
    content:
      "RIKKRIUK.DEV — Portofolio Riki Ridwan Fullstack Software Developer bersama karakter 3D Mini Riki",
  },
  {
    "script:ld+json": {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${SITE_URL}#website`,
          url: SITE_URL,
          name: "RIKKRIUK.DEV",
          description: "Portofolio Riki Ridwan — Fullstack Software Developer",
          inLanguage: ["id-ID", "en-US"],
        },
        {
          "@type": "Person",
          "@id": `${SITE_URL}#person`,
          name: "Riki Ridwan",
          alternateName: "RIKKRIUK",
          jobTitle: "Fullstack Software Developer",
          url: SITE_URL,
          email: "mailto:rikiridwan949@gmail.com",
          image: `${SITE_URL}rikkriuk-logo.png`,
          address: {
            "@type": "PostalAddress",
            addressLocality: "Cianjur",
            addressRegion: "Jawa Barat",
            addressCountry: "ID",
          },
          sameAs: [
            "https://www.linkedin.com/in/riki-ridwan-9779ba306",
            "https://github.com/rikkriuk",
          ],
        },
      ],
    },
  },
];

export default function HomeRoute({ loaderData }: Route.ComponentProps) {
  const navigate = useNavigate();

  return (
    <PortfolioContentProvider
      initialData={loaderData.cms}
      initialError={loaderData.error}
    >
      <PortfolioShell onOpenLetters={() => navigate("/letters")} />
    </PortfolioContentProvider>
  );
}
