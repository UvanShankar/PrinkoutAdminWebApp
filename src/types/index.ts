export interface NavItem {
  id: 'dashboard' | 'orders' | 'merchants' | 'customers' | 'services' | 'pricing' | 'reports' | 'settings';
  label: string;
  icon: string;
  subItems?: { id: string; label: string }[];
}

export interface MetricCardData {
  title: string;
  value: string | number;
  change?: string;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
  color?: string;
}

export interface OverviewAnalytics {
  totalOrders: number;
  totalGmv: number;
  activeMerchants: number;
  totalCustomers: number;
  prinkoutRevenue: number;
  averageOrderValue: number;
  netRevenue: number;
  repeatCustomerRate: number;
  ordersByStatus: {
    completed: number;
    inProgress: number;
    pending: number;
    cancelled: number;
  };
  topServices: {
    name: string;
    orders: number;
    pct: number;
  }[];
  orderTrend: {
    date: string;
    orders: number;
    gmv: number;
    revenue: number;
  }[];
  revenueTrend: {
    period: string;
    gmv: number;
    revenue: number;
  }[];
  keyInsights: string[];
}

export interface RevenueAnalytics {
  gmv: number;
  platformCommission: number;
  platformFees: number;
  paymentGatewayCharges: number;
  refundAmount: number;
  netPlatformEarnings: number;
  avgRevenuePerOrder: number;
  revenueTrend: {
    date: string;
    gmv: number;
    commission: number;
    fees: number;
  }[];
  revenueSummary: {
    metric: string;
    amount: number;
    change: string;
  }[];
  breakdown: {
    commission: number;
    commissionPct: number;
    platformFees: number;
    platformFeesPct: number;
  };
  keyInsights: string[];
}

export interface OrdersAnalytics {
  totalOrders: number;
  completed: number;
  completedPct: number;
  inProgress: number;
  inProgressPct: number;
  pending: number;
  pendingPct: number;
  cancelled: number;
  cancelledPct: number;
  averageOrderValue: number;
  completionRate: string;
  cancellationRate: string;
  avgPrintingTime: string;
  peakOrderTime: string;
  orderLifecycle: {
    placed: number;
    paid: number;
    printing: number;
    ready: number;
    completed: number;
  };
  recentOrders: {
    orderId: string;
    service: string;
    value: number;
    status: string;
    time: string;
    customerName: string;
  }[];
}

export interface AdminComment {
  id: string;
  text: string;
  author: string;
  createdAt: string;
  statusChange?: string;
}

export interface MerchantDocItem {
  id: string;
  name: string;
  type?: string;
  url: string;
  uploadedAt?: string;
}

export interface MerchantPhotoItem {
  id: string;
  name?: string;
  url: string;
  uploadedAt?: string;
}

export interface MerchantItem {
  rank: number;
  shopId: string;
  name: string;
  ownerName: string;
  mobile: string;
  email?: string;
  address?: string;
  area?: string;
  city?: string;
  pincode?: string;
  description?: string;
  location: string;
  orders: number;
  orderValue: number;
  commission: number;
  status: 'Verified' | 'Pending' | 'Resubmitted' | 'Inactive' | string;
  verificationStatus?: string;
  isResubmitted?: boolean;
  resubmittedAt?: string;
  joinedOn: string;
  lastActive: string;

  // Rich merchant portal details:
  businessType?: string;
  gstNumber?: string;
  shopLicenseNo?: string;
  upiId?: string;
  openingTime?: string;
  closingTime?: string;
  workingDays?: string[];
  documents?: MerchantDocItem[];
  photos?: (string | MerchantPhotoItem)[];
  services?: string[];
  servicesOffered?: string[];
  pricingCombinations?: any[];
  standardPrintsPricing?: any;
  bwPrice?: number;
  colorPrice?: number;
  isVerified?: boolean;
  isSetupCompleted?: boolean;
  verificationSubmittedAt?: string;
  adminComments?: AdminComment[];
}

export interface MerchantsAnalytics {
  totalMerchants: number;
  activeMerchants: number;
  activePct: number;
  ordersPerMerchant: string;
  revenuePerMerchant: number;
  platformCommission: number;
  topMerchants: MerchantItem[];
  merchantStatus: {
    active: number;
    onboarding: number;
    resubmitted?: number;
    inactive: number;
    blocked: number;
  };
}

export interface CustomerItem {
  id: string;
  name: string;
  mobile: string;
  location: string;
  orders: number;
  totalSpent: number;
  lastActive: string;
  status: 'Active' | 'Blocked';
  joinedOn: string;
}

export interface CustomersAnalytics {
  totalCustomers: number;
  activeCustomers: number;
  activePct: number;
  newCustomers: number;
  repeatCustomers: number;
  repeatPct: number;
  avgOrdersPerCustomer: string;
  avgCustomerSpend: number;
  customerSegmentation: {
    oneTime: number;
    repeat: number;
    regular: number;
    power: number;
  };
  customers: CustomerItem[];
  topCustomers: CustomerItem[];
}

export interface ServicesAnalytics {
  totalOrders: number;
  totalGmv: number;
  platformRevenue: number;
  mostOrderedService?: string;
  revenueByService?: any[];
  servicesBreakdown: {
    name: string;
    orders: number;
    share: number;
    gmv: number;
    growth: string;
  }[];
  popularDocumentTypes: {
    type: string;
    demand: string;
    avgPages: number;
    primaryUsers: string;
  }[];
}

export interface LocationItem {
  city: string;
  orders: number;
  gmv: number;
  merchants: number;
  revenue: number;
  share: number;
}

export interface LocationsAnalytics {
  totalOrders: number;
  totalGmv: number;
  platformRevenue: number;
  activeCitiesCount: number;
  totalAreas: number;
  activeCities: LocationItem[];
  topAreas: {
    area: string;
    city: string;
    orders: number;
    shops: number;
    growth: string;
  }[];
}

export interface OrderItem {
  orderId: string;
  shopId: string;
  shopName: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  status: string;
  totalPrice: number;
  createdAt: string;
  serviceType: string;
  pages: number;
  copies: number;
  color: string;
  paperType: string;
  fileUrl?: string;
  fileName?: string;
}

export interface SplitSettlementConfig {
  enabled: boolean;
  transferMode: 'hold_until_fulfillment' | 'instant_auto_transfer';
  holdReleaseTrigger: 'order_ready' | 'order_completed';
  allowFallbackToStandard: boolean;
  autoReleaseMinutes?: number;
  notifyMerchantOnRelease?: boolean;
}

export interface PricingConfig {
  commissionRate: number;
  minCommission: number;
  waiverThreshold: number;
  splitSettlement?: SplitSettlementConfig;
  commissionTiers: {
    id: number;
    range: string;
    rate: string;
    min: string;
    status: string;
  }[];
  platformFeeEnabled: boolean;
  platformFeeType: string;
  platformFeeAmount: number;
  platformFeeMinOrder: number;
  platformFeeRules: {
    id: number;
    condition: string;
    fee: string;
    appliesTo: string;
    status: string;
  }[];
  serviceCategories: {
    id: string;
    name: string;
    commission: string;
    active: boolean;
  }[];
  servicePricing: {
    service: string;
    unit: string;
    priceRange: string;
    commission: string;
    status: string;
  }[];
  globalSettings: {
    defaultPricingSource: string;
    priceVisibility: string;
    allowMerchantCustomPricing: boolean;
    enforceMinPrice: boolean;
    priceRounding: string;
    currency: string;
    gstApplicable: boolean;
    gstRate: string;
    autoInvoiceGeneration: boolean;
    minOrderValue: number;
  };
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  mobile?: string;
}

export interface AdminAuth {
  token: string;
  refreshToken?: string;
  admin: AdminUser;
}

export interface ServiceableLocation {
  pincode: string;
  area: string;
  city: string;
  state: string;
  active: boolean;
  tier?: string;
  notes?: string;
  merchantsCount?: number;
  ordersCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ServiceabilityCheckResult {
  serviceable: boolean;
  status: 'ACTIVE' | 'COMING_SOON';
  pincode: string;
  location?: ServiceableLocation | null;
  message: string;
  supportedPincodes?: { pincode: string; area: string; city: string }[];
}
