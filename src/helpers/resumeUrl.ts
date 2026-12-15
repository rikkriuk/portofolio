export type ResolvedResumeLinks = {
  kind: "gdoc" | "drive" | "external";
  previewUrl: string;
  downloadUrl: string;
  openUrl: string;
};

export function resolveResumeLinks(rawUrl?: string | null): ResolvedResumeLinks | null {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return null;

  const docsMatch = trimmed.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch) {
    const docId = docsMatch[1];
    return {
      kind: "gdoc",
      previewUrl: `https://docs.google.com/document/d/${docId}/preview`,
      downloadUrl: `https://docs.google.com/document/d/${docId}/export?format=pdf`,
      openUrl: trimmed,
    };
  }

  const driveMatch = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    const fileId = driveMatch[1];
    return {
      kind: "drive",
      previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
      openUrl: trimmed,
    };
  }

  return {
    kind: "external",
    previewUrl: trimmed,
    downloadUrl: trimmed,
    openUrl: trimmed,
  };
}
