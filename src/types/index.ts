export type UserRole = "user" | "seller" | "admin";
export type SellerStatus = "pending" | "approved" | "rejected" | null;
export type AccountStatus = "active" | "banned";
export type ListingCondition = "like_new" | "excellent" | "good" | "fair";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ListingStatus = "active" | "sold" | "archived";
export type OrderStatus =
  | "pending"
  | "confirmed"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";
export type PaymentStatus = "pending" | "paid" | "refunded" | "failed";

export interface UserProfile {
  id: string;
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  sellerStatus: SellerStatus;
  status: AccountStatus;
  storeName: string | null;
  avatar: string | null;
  avatarUrl?: string | null;
  image?: string | null;
  phone: string | null;
  address: string | null;
  bio: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface SellerApplication {
  id: string;
  _id: string;
  userId: string;
  userName: string;
  userEmail: string;
  storeName: string;
  storeDescription: string;
  phone: string;
  city: string;
  categories: string[];
  idDocumentUrl: string | null;
  status: ApprovalStatus;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Category {
  id: string;
  _id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  image: string | null;
  isActive: boolean;
  listingCount: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface Listing {
  id: string;
  _id: string;
  title: string;
  slug: string;
  description: string;
  price: number;
  originalPrice: number | null;
  currency: string;
  condition: ListingCondition;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  sellerId: string;
  sellerName: string;
  storeName: string;
  images: string[];
  location: string;
  stock: number;
  tags: string[];
  isNegotiable: boolean;
  sustainabilityNote: string;
  approvalStatus: ApprovalStatus;
  rejectionReason: string | null;
  status: ListingStatus;
  views: number;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface OrderItem {
  listingId: string;
  title: string;
  slug: string;
  image: string | null;
  price: number;
  quantity: number;
  lineTotal: number;
  sellerId: string;
  sellerName: string;
  storeName: string;
  categoryId: string;
  categoryName: string;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state?: string;
  postalCode?: string;
  country?: string;
}

export interface Order {
  id: string;
  _id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  items: OrderItem[];
  sellerIds: string[];
  shippingAddress: ShippingAddress;
  notes: string;
  subtotal: number;
  shippingFee: number;
  totalAmount: number;
  currency: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  stripeSessionId: string | null;
  transactionId: string | null;
  trackingNumber: string | null;
  carrier: string | null;
  statusHistory: { status: string; note: string; at: string; by: string }[];
  paidAt: string | null;
  deliveredAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  review?: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
  } | null;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  userId: string;
  sessionId: string;
  transactionId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  provider: string;
  paymentMethod: string;
  paidAt: string | null;
  createdAt: string | null;
}

export interface Review {
  id: string;
  orderId: string;
  listingId: string;
  listingTitle: string;
  sellerId: string;
  buyerId: string;
  buyerName: string;
  buyerAvatar: string | null;
  rating: number;
  comment: string;
  createdAt: string | null;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string | null;
}

export interface CartItem {
  listing: Listing;
  quantity: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
  unreadCount?: number;
  averageRating?: number;
  totalReviews?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta;
  code?: string;
}
