export type VerificationMethod = 'meta' | 'file' | 'dns';
export type SiteStatus = 'pending' | 'verified';

export interface SitePageItem {
  index: number;
  path: string;
  title: string;
  description: string;
  screenshotUrl: string;
}

export interface SiteRecord {
  id: string;
  slug: string;
  domain: string;
  url: string;
  title: string;
  description: string;
  designAnalysis: string;
  promptPreview: string;
  faviconUrl: string;
  screenshotUrl: string;
  pageType: string;
  category: string;
  style: string;
  industry: string;
  colors: string[];
  stack: string[];
  country: string;
  ownerId: string;
  ownerEmail: string;
  status: SiteStatus;
  verificationCode: string;
  verificationMethod?: VerificationMethod;
  verificationStartedAt: number;
  verificationLastCheckedAt: number;
  verificationError?: string;
  pagesLimit: number;
  pagesUsed: number;
  pages: SitePageItem[];
  views: number;
  views14d: number;
  copies: number;
  copies14d: number;
  createdAt: number;
  verifiedAt?: number;
  isSeed?: boolean;
}

export interface PublicSiteSummary {
  id: string;
  slug: string;
  domain: string;
  url: string;
  title: string;
  description: string;
  designAnalysis: string;
  promptPreview: string;
  faviconUrl: string;
  screenshotUrl: string;
  pageType: string;
  category: string;
  style: string;
  industry: string;
  colors: string[];
  stack: string[];
  country: string;
  status: SiteStatus;
  pagesLimit: number;
  pagesUsed: number;
  freePagesCount: number;
  hasPaidPages: boolean;
  pages: SitePageItem[];
  views: number;
  views14d: number;
  copies: number;
  copies14d: number;
  createdAt: number;
  verifiedAt?: number;
  isOwner?: boolean;
}

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  passwordHash: string;
  salt: string;
  googleId?: string;
  walletBalanceInr: number;
  createdAt: number;
  notifications: Array<{
    id: string;
    message: string;
    createdAt: number;
    read: boolean;
  }>;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  type: 'topup' | 'deduction' | 'refund';
  amountInr: number;
  description: string;
  siteId?: string;
  siteDomain?: string;
  pagesAdded?: number;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  status: 'pending' | 'completed' | 'failed';
  createdAt: number;
}

export interface SponsorRecord {
  id: string;
  company: string;
  website: string;
  email: string;
  tagline: string;
  screenshotUrl: string;
  placement: 'feed' | 'sidebar';
  startDate: string;
  endDate: string;
  status: 'active' | 'pending' | 'expired';
  createdAt: number;
}

export interface SponsorEnquiry {
  id: string;
  company: string;
  website: string;
  email: string;
  message: string;
  createdAt: number;
}

export interface AnalyticsDailyPoint {
  date: string;
  visitors: number;
  pageviews: number;
  verifications: number;
}

export interface DatabaseState {
  users: UserRecord[];
  sites: SiteRecord[];
  transactions: TransactionRecord[];
  sponsors: SponsorRecord[];
  sponsorEnquiries: SponsorEnquiry[];
  analyticsDaily: AnalyticsDailyPoint[];
  totalVisitors24h: number;
}
