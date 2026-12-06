import type {
  ActiveItem,
  Address,
  Area,
  Beneficiary,
  BillFilters,
  BillProduct,
  Booking,
  BookingDetail,
  CableVerification,
  CartItem,
  City,
  CitySlug,
  Conversation,
  CursorPage,
  DataPlan,
  Deal,
  DealFilters,
  DeleteAccountBlocker,
  Dispute,
  IntegrityBreakdown,
  Message,
  MessageAttachment,
  MeterVerification,
  Notification,
  NotificationPreferences,
  Order,
  OrderDetail,
  PayReceipt,
  Place,
  PlaceFilters,
  PointsEntry,
  PointsSummary,
  Product,
  ProductFilters,
  Professional,
  ProfessionalFilters,
  Quote,
  QuoteComparison,
  Referral,
  RentalFilters,
  RentalItem,
  RequestDetail,
  RequestDraft,
  Review,
  ReviewSubject,
  ReviewSubmission,
  SavedSearch,
  Schedule,
  SearchCounts,
  SearchSuggestion,
  Service,
  ServiceRequest,
  Space,
  SpaceFilters,
  Store,
  StoreFilters,
  Ticket,
  UsedItem,
  ProductFilters as UsedItemFilters,
} from "@proximart/shared";


/**
 * Repository contracts. The backend engineer implements these against Supabase
 * and nothing above this line changes: components → hooks → repo interface →
 * (mock | supabase).
 *
 * Every method throws a RepoError on failure and returns plain JSON-safe data.
 * No React, no fetch, no caching concerns live in here.
 */

export interface GeoRepo {
  listCities(): Promise<City[]>;
  getCity(slug: CitySlug): Promise<City | null>;
  listAreas(citySlug: CitySlug): Promise<Area[]>;
  getArea(slug: string): Promise<Area | null>;
}

export interface ProfessionalsRepo {
  list(filters: ProfessionalFilters): Promise<CursorPage<Professional>>;
  getBySlug(slug: string): Promise<Professional | null>;
  listRelated(id: string, limit: number): Promise<Professional[]>;
  listServices(professionalId: string): Promise<Service[]>;
}

export interface StoresRepo {
  list(filters: StoreFilters): Promise<CursorPage<Store>>;
  getBySlug(slug: string): Promise<Store | null>;
  listDeals(storeId: string): Promise<Deal[]>;
  isFollowing(storeId: string): Promise<boolean>;
  setFollowing(storeId: string, following: boolean): Promise<boolean>;
}

export interface ProductsRepo {
  list(filters: ProductFilters): Promise<CursorPage<Product>>;
  listUsed(filters: UsedItemFilters): Promise<CursorPage<UsedItem>>;
  getBySlug(slug: string): Promise<Product | null>;
  getUsedBySlug(slug: string): Promise<UsedItem | null>;
  listForStore(storeId: string, limit: number): Promise<Product[]>;
  listSimilar(slug: string, limit: number): Promise<Product[]>;
  listFromSeller(sellerId: string, limit: number): Promise<UsedItem[]>;
}

export interface RentalsRepo {
  list(filters: RentalFilters): Promise<CursorPage<RentalItem>>;
  getBySlug(slug: string): Promise<RentalItem | null>;
  /** Days already taken, as ISO dates — the picker greys them out. */
  listBookedDates(slug: string): Promise<string[]>;
}

export interface SpacesRepo {
  list(filters: SpaceFilters): Promise<CursorPage<Space>>;
  getBySlug(slug: string): Promise<Space | null>;
  listBookedDates(slug: string): Promise<string[]>;
}

export interface PlacesRepo {
  list(filters: PlaceFilters): Promise<CursorPage<Place>>;
  getBySlug(slug: string): Promise<Place | null>;
  claim(
    slug: string,
    input: { name: string; phone: string; role: string },
  ): Promise<{ status: "pending"; review_days: number }>;
  suggestEdit(slug: string, note: string): Promise<{ status: "received"; reference: string }>;
}

export interface DealsRepo {
  list(filters: DealFilters): Promise<Deal[]>;
}

export interface BillsRepo {
  list(filters: BillFilters): Promise<BillProduct[]>;
  get(id: string): Promise<BillProduct | null>;
  listPlans(network: string): Promise<DataPlan[]>;
  receipts(): Promise<PayReceipt[]>;
  receipt(id: string): Promise<PayReceipt | null>;
  verifyMeter(input: { disco: string; meter: string; type: "prepaid" | "postpaid" }): Promise<MeterVerification>;
  verifyCable(input: { provider: string; smartcard: string }): Promise<CableVerification>;
  beneficiaries(): Promise<Beneficiary[]>;
  schedules(): Promise<Schedule[]>;
  purchase(input: {
    category: BillProduct["category"];
    provider: string;
    productName: string;
    target: string;
    targetLabel: string;
    amountKobo: number;
    feeKobo: number;
    customerName?: string | null;
    simulate?: "success" | "failure" | "pending";
  }): Promise<PayReceipt>;
}

export interface ReviewsRepo {
  listForSubject(subject: ReviewSubject, subjectId: string, limit?: number): Promise<Review[]>;
}

export interface TrustRepo {
  getIntegrityBreakdown(subjectId: string, score: number): Promise<IntegrityBreakdown>;
}

export interface CartRepo {
  get(): Promise<CartItem[]>;
  add(item: Omit<CartItem, "id">): Promise<CartItem[]>;
  updateQuantity(id: string, quantity: number): Promise<CartItem[]>;
  remove(id: string): Promise<CartItem[]>;
  clear(): Promise<CartItem[]>;
}

export interface BookingsRepo {
  listMine(): Promise<Booking[]>;
  get(id: string): Promise<Booking | null>;
  getDetail(id: string): Promise<BookingDetail | null>;
  /** The customer's answer at the end of the job. Drives the review prompt. */
  decide(
    id: string,
    decision: "complete" | "correction" | "problem",
  ): Promise<BookingDetail | null>;
  submitReview(input: ReviewSubmission): Promise<{ review_id: string; points_awarded: number }>;
}

export interface OrdersRepo {
  listMine(): Promise<Order[]>;
  get(id: string): Promise<Order | null>;
  getDetail(id: string): Promise<OrderDetail | null>;
  confirmReceipt(id: string): Promise<OrderDetail>;
}

export interface RequestsRepo {
  listMine(): Promise<ServiceRequest[]>;
  listQuotes(requestId: string): Promise<Quote[]>;
  get(id: string): Promise<RequestDetail | null>;
  create(draft: RequestDraft): Promise<ServiceRequest>;
  compare(requestId: string): Promise<QuoteComparison[]>;
  acceptQuote(quoteId: string): Promise<Booking>;
  declineQuote(quoteId: string, reason: string): Promise<void>;
}

export interface ConversationsRepo {
  list(): Promise<Conversation[]>;
  get(id: string): Promise<Conversation | null>;
  listMessages(conversationId: string): Promise<Message[]>;
  send(
    conversationId: string,
    input: {
      body: string;
      kind?: Message["kind"];
      attachments?: MessageAttachment[];
      duration_seconds?: number;
    },
  ): Promise<Message>;
  markRead(conversationId: string): Promise<void>;
  report(conversationId: string, reason: string): Promise<void>;
  block(conversationId: string): Promise<void>;
}

export interface NotificationsRepo {
  list(): Promise<Notification[]>;
  unreadCount(): Promise<number>;
  markRead(id: string): Promise<Notification[]>;
  markAllRead(): Promise<Notification[]>;
  preferences(): Promise<NotificationPreferences>;
  savePreferences(next: NotificationPreferences): Promise<NotificationPreferences>;
}

export interface DisputesRepo {
  listMine(): Promise<Dispute[]>;
  get(id: string): Promise<Dispute | null>;
  create(input: {
    subject_kind: "booking" | "order" | "rental" | "space";
    subject_id: string;
    issue: string;
    description: string;
    desired_outcome: string;
    evidence: string[];
  }): Promise<Dispute>;
  appeal(id: string, body: string): Promise<Dispute>;
}

export interface SearchRepo {
  counts(query: string): Promise<SearchCounts>;
  suggest(query: string): Promise<SearchSuggestion | null>;
  listSaved(): Promise<SavedSearch[]>;
  save(input: { label: string; queryString: string; resultCount: number }): Promise<SavedSearch[]>;
  remove(id: string): Promise<SavedSearch[]>;
}

/** Everything that belongs to the signed-in person rather than to a listing. */
export interface CustomerRepo {
  listAddresses(): Promise<Address[]>;
  addAddress(input: Omit<Address, "id" | "is_demo">): Promise<Address[]>;
  removeAddress(id: string): Promise<Address[]>;
  activeItems(): Promise<ActiveItem[]>;
  recentlyViewed(): Promise<RecentlyViewed[]>;
  recordView(kind: string, id: string, label: string, href: string): Promise<void>;
  points(): Promise<{ summary: PointsSummary; entries: PointsEntry[] }>;
  referral(): Promise<Referral>;
  tickets(): Promise<Ticket[]>;
  createTicket(input: { subject: string; category: Ticket["category"]; body: string }): Promise<Ticket>;
  replyTicket(id: string, body: string): Promise<Ticket>;
  deleteBlockers(): Promise<DeleteAccountBlocker[]>;
  requestDeletion(reason: string): Promise<{ scheduled_for: string; grace_days: number }>;
}

export type RecentlyViewed = { kind: string; id: string; label: string; href: string; at: string };

export interface Repositories {
  auth: AuthRepo;
  search: SearchRepo;
  customer: CustomerRepo;
  disputes: DisputesRepo;
  onboarding: OnboardingRepo;
  geo: GeoRepo;
  professionals: ProfessionalsRepo;
  stores: StoresRepo;
  products: ProductsRepo;
  rentals: RentalsRepo;
  spaces: SpacesRepo;
  places: PlacesRepo;
  deals: DealsRepo;
  bills: BillsRepo;
  reviews: ReviewsRepo;
  trust: TrustRepo;
  cart: CartRepo;
  bookings: BookingsRepo;
  orders: OrdersRepo;
  requests: RequestsRepo;
  conversations: ConversationsRepo;
  notifications: NotificationsRepo;
}

/* -------------------------------------------------------------------------- */
/* Auth and onboarding                                                        */
/* -------------------------------------------------------------------------- */

/**
 * How somebody proved who they are. `phone` and `email` both end in a code;
 * `google` returns straight from the provider.
 */
import type {
  AccountResolution,
  AuthChallenge,
  AuthSession,
  BankOption,
  ClaimablePlace,
  DeviceSession,
  OnboardingDraft,
  OnboardingRole,
  PasskeySummary,
  SignUpProfile,
} from "@proximart/shared";

export type {
  AccountResolution,
  AuthAccount,
  AuthChallenge,
  AuthFailureCode,
  AuthMethod,
  AuthPurpose,
  AuthSession,
  BankOption,
  ClaimablePlace,
  DeviceSession,
  OnboardingDraft,
  OnboardingRole,
  PasskeySummary,
  SignUpProfile,
  UseCase,
} from "@proximart/shared";
export { AuthError } from "@proximart/shared";

export interface AuthRepo {
  /* Sign-up */
  startPhoneSignUp(phone: string): Promise<AuthChallenge>;
  startEmailSignUp(email: string, password: string): Promise<AuthChallenge>;
  startGoogleSignUp(): Promise<AuthSession>;
  verifyCode(challengeId: string, code: string): Promise<{ sign_up_token: string }>;
  resendCode(challengeId: string): Promise<AuthChallenge>;
  completeSignUp(input: {
    sign_up_token: string;
    phone: string | null;
    email: string | null;
    password: string | null;
    profile: SignUpProfile;
  }): Promise<AuthSession>;

  /* Sign-in */
  signInWithPassword(email: string, password: string): Promise<AuthSession>;
  startPhoneSignIn(phone: string): Promise<AuthChallenge>;
  verifySignInCode(challengeId: string, code: string): Promise<AuthSession>;
  signInWithGoogle(): Promise<AuthSession>;
  signInWithPasskey(): Promise<AuthSession>;
  isPasskeySupported(): boolean;

  /* Password reset */
  requestPasswordReset(email: string): Promise<AuthChallenge>;
  /** Checks the reset code without spending it, so the next step can be reached. */
  verifyResetCode(challengeId: string, code: string): Promise<void>;
  resetPassword(challengeId: string, code: string, newPassword: string): Promise<AuthSession>;

  /* Session management */
  getSession(): Promise<AuthSession | null>;
  signOut(): Promise<void>;
  listSessions(): Promise<DeviceSession[]>;
  revokeSession(id: string): Promise<DeviceSession[]>;
  revokeOtherSessions(): Promise<DeviceSession[]>;
  changePassword(currentPassword: string, newPassword: string): Promise<void>;
  startPhoneChange(newPhone: string): Promise<AuthChallenge>;
  confirmPhoneChange(challengeId: string, code: string): Promise<AuthSession>;
  listPasskeys(): Promise<PasskeySummary[]>;
  removePasskey(id: string): Promise<PasskeySummary[]>;
}

export interface OnboardingRepo {
  getDraft(role: OnboardingRole): Promise<OnboardingDraft | null>;
  saveDraft(role: OnboardingRole, step: number, data: Record<string, unknown>): Promise<OnboardingDraft>;
  completeDraft(role: OnboardingRole, data: Record<string, unknown>): Promise<OnboardingDraft>;
  discardDraft(role: OnboardingRole): Promise<void>;
  checkStoreSlug(slug: string): Promise<{ available: boolean; suggestion: string | null }>;
  listBanks(query?: string): Promise<BankOption[]>;
  resolveAccount(bankCode: string, accountNumber: string): Promise<AccountResolution>;
  searchClaimablePlaces(query: string): Promise<ClaimablePlace[]>;
}
