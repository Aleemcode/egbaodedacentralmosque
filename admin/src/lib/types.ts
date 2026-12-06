export type Role = 'superadmin' | 'admin' | 'viewer';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
  active: boolean;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Summary {
  target: number;
  openingBalance: number;
  recordedDonations: number;
  donationCount: number;
  totalRaised: number;
  outstanding: number;
  surplus: number;
  percent: number;
  lastUpdated: string | null;
}

export type DonationKind = 'individual' | 'public';

export interface Donation {
  id: string;
  /** public: money raised from the public; donorName is its source and there are no contact details. */
  kind: DonationKind;
  donorName: string;
  amount: number;
  date: string;
  phone: string | null;
  email: string | null;
  channel: string;
  details: string | null;
  pledgeId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PledgeStatus = 'new' | 'contacted' | 'fulfilled' | 'cancelled';

export interface PledgeItem {
  materialId: string;
  name: string;
  qty: number;
  unit: string;
  unitRate: number;
  subtotal: number;
}

export interface Pledge {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  amount: number;
  items: PledgeItem[];
  message: string | null;
  source: 'website' | 'admin';
  status: PledgeStatus;
  adminNotes: string | null;
  donationId: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryImage {
  id: string;
  title: string;
  caption: string | null;
  category: 'exterior' | 'interior' | 'progress' | 'community';
  src: string;
  builtIn: boolean;
  mime: string | null;
  sizeBytes: number | null;
  sortOrder: number;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Dashboard {
  summary: Summary;
  pledges: {
    byStatus: Record<PledgeStatus, { count: number; amount: number }>;
    open: { count: number; amount: number };
    total: number;
  };
  thisMonth: { amount: number; count: number };
  averageDonation: number;
  largestDonation: { donorName: string; amount: number; date: string } | null;
  donorCount: number;
  byKind: Record<DonationKind, { count: number; amount: number }>;
  months: { month: string; total: number; count: number }[];
  images: { total: number; published: number };
  activeUsers: number;
  recentDonations: { id: string; kind: DonationKind; donorName: string; amount: number; date: string; channel: string }[];
  recentPledges: { id: string; name: string; amount: number; status: PledgeStatus; source: string; createdAt: string }[];
}
