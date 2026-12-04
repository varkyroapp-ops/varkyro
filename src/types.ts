export interface UserNotification {
  id: string;
  message: string;
  createdAt: number;
  read: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  walletBalanceInr: number;
  createdAt: number;
  notifications: UserNotification[];
}

export interface SitePageItem {
  index: number;
  path: string;
  title: string;
  description: string;
  screenshotUrl: string;
}

export interface SiteItem {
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
  status: 'pending' | 'verified';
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
  verificationCode?: string;
  verificationStartedAt?: number;
  verificationLastCheckedAt?: number;
  verificationError?: string;
}

export interface SponsorItem {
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
}

export interface TransactionItem {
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

export interface StatsData {
  online: number;
  sites: number;
  pages: number;
  verifiedOwners: number;
  categories: number;
  countries: number;
  visitors24h: number;
  analyticsDaily: Array<{
    date: string;
    visitors: number;
    pageviews: number;
    verifications: number;
  }>;
}
