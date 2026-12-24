import { createContext, useContext } from "react";

export interface CmsSiteProfile {
  pdfUrl?: string | null;
  general?: {
    brandName?: string;
    versionBadge?: string;
    signatureTag?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    profilePhotoUrl?: string;
  };
  hero?: {
    id?: Record<string, unknown>;
    en?: Record<string, unknown>;
  };
  resume?: {
    id?: Record<string, unknown>;
    en?: Record<string, unknown>;
  };
  languages?: Array<{
    labelId: string;
    labelEn: string;
    variant?: string;
  }>;
  socials?: Array<{
    label: string;
    iconKey: string;
    url: string;
  }>;
  sections?: {
    id?: Record<string, string>;
    en?: Record<string, string>;
  };
}

export interface CmsSkill {
  id: string;
  kind: "TECH" | "SOFT" | "TOOL";
  name: string;
  iconUrl?: string | null;
  iconKey?: string | null;
  accentBg?: string | null;
  showInMarquee: boolean;
  showInArena: boolean;
  titleId?: string | null;
  descriptionId?: string | null;
  titleEn?: string | null;
  descriptionEn?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsProject {
  id: string;
  slug: string;
  category: "fullstack" | "frontend" | "backend";
  year: string;
  bgColor: string;
  rotate: string;
  colSpan: string;
  artStyle: string;
  thumbnailUrl?: string | null;
  liveUrl?: string | null;
  repoUrl?: string | null;
  totalUsers?: string | null;
  stack: string[];
  titleId: string;
  badgeLabelId: string;
  descriptionId: string;
  highlightsId: string[];
  titleEn: string;
  badgeLabelEn: string;
  descriptionEn: string;
  highlightsEn: string[];
  sortOrder: number;
  isActive: boolean;
}

export interface CmsExperienceRole {
  positionId: string;
  nameId: string;
  descriptionId: string;
  positionEn: string;
  nameEn: string;
  descriptionEn: string;
  startAt: number;
  endAt: number;
  isOngoing: boolean;
}

export interface CmsExperience {
  id: string;
  companyName: string;
  shortCode: string;
  logoUrl?: string | null;
  addressId: string;
  addressEn: string;
  roles: CmsExperienceRole[];
  sortOrder: number;
  isActive: boolean;
}

export interface CmsEducation {
  id: string;
  kind: "EDUCATION" | "BOOTCAMP";
  name: string;
  startAt?: number | null;
  endAt?: number | null;
  isOngoing: boolean;
  periodLabelId?: string | null;
  periodLabelEn?: string | null;
  location: string;
  serviceById?: string | null;
  serviceByEn?: string | null;
  degreeOrProgramId: string;
  degreeOrProgramEn: string;
  summaryId: string;
  summaryEn: string;
  highlightsId: string[];
  highlightsEn: string[];
  tagsId: string[];
  tagsEn: string[];
  cardClass: string;
  sortOrder: number;
  isActive: boolean;
}

export interface CmsCertificate {
  id: string;
  name: string;
  issuer: string;
  category: string;
  credentialId: string;
  url: string;
  previewEmbedUrl?: string | null;
  bg: string;
  sortOrder: number;
  isActive: boolean;
}

export interface PortfolioPublicPayload {
  profile: CmsSiteProfile | null;
  techSkills: CmsSkill[];
  toolSkills?: CmsSkill[];
  softSkills: CmsSkill[];
  projects: CmsProject[];
  experiences: CmsExperience[];
  educations: CmsEducation[];
  bootcamps: CmsEducation[];
  certificates: CmsCertificate[];
}

export interface PortfolioContentContextValue {
  cms: PortfolioPublicPayload | null;
  isLoadedFromCms: boolean;
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export const PortfolioContentContext =
  createContext<PortfolioContentContextValue>({
    cms: null,
    isLoadedFromCms: false,
    loading: true,
    error: null,
    reload: () => undefined,
  });

export function usePortfolioContent() {
  return useContext(PortfolioContentContext);
}
