export function needsDarkIconInvert(name: string, iconUrl: string): boolean {
  const upperName = name.toUpperCase();
  const lowerUrl = iconUrl.toLowerCase();

  return (
    upperName.includes("REMIX") ||
    upperName.includes("NEXT") ||
    upperName.includes("GITHUB") ||
    upperName.includes("VERCEL") ||
    upperName.includes("EXPRESS") ||
    upperName.includes("NOTION") ||
    lowerUrl.includes("remix") ||
    lowerUrl.includes("nextjs") ||
    lowerUrl.includes("github") ||
    lowerUrl.includes("vercel") ||
    lowerUrl.includes("express")
  );
}
