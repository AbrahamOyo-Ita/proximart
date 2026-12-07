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
  ActiveRental,
  AvailabilityState,
  BulkRow,
  CalendarBlock,
  ClaimedPlace,
  CustomerRecord,
  DepositClaim,
  EarningsSummary,
  Invoice,
  Lead,
  ManagedRental,
  ManagedSpace,
  PayoutAccount,
  Period,
  PlanState,
  PlanTierId,
  ProAnalytics,
  ProBooking,
  ProBookingStatus,
  ProfessionalPackage,
  PortfolioItem,
  QuoteDraft,
  RentalEvidence,
  RentalRequest,
  SellerDeal,
  SellerOrder,
  SellerProduct,
  SellerReview,
  ServiceItem,
  SpaceDay,
  SpaceEnquiry,
  SpaceReservation,
  StatMetric,
  StoreOrderStatus,
  StoreProfile,
  VisitorReview,
  WorkspaceOverview,
  WorkspaceRole,
  AdminCategory,
  AdminCityRecord,
  AdminDashboard,
  AdminListParams,
  AdminListing,
  AdminPage,
  AdminPayment,
  AdminPlace,
  AdminPlan,
  AdminRange,
  AdminSession,
  AdminTransaction,
  AdminUser,
  AgentRecord,
  AuditEntry,
  BusinessClaim,
  CommunityPost,
  DisputeCase,
  FeatureFlag,
  FraudReport,
  FreeTierMetric,
  IntegrityEvent,
  PayTransaction,
  PromotionSubmission,
  ReconciliationRow,
  RefundRequest,
  ReportedReview,
  StaffRole,
  SupportTicket,
  VerificationCase,
  AdminActivityEntry,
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
  /** `null` for a new provider, who has no score yet. */
  getIntegrityBreakdown(subjectId: string, score: number | null): Promise<IntegrityBreakdown | null>;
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
  admin: AdminRepo;
  workspace: WorkspaceRepo;
  pro: ProRepo;
  store: StoreRepo;
  rentalManage: RentalManageRepo;
  spaceManage: SpaceManageRepo;
  businessManage: BusinessManageRepo;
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


/* ------------------------------------------------------------ seller tools */

export interface WorkspaceRepo {
  /** One dashboard payload per role: today's list, stats, integrity, plan. */
  overview(role: WorkspaceRole): Promise<WorkspaceOverview>;
  stats(role: WorkspaceRole, period: Period): Promise<StatMetric[]>;
  setAvailability(role: WorkspaceRole, value: boolean): Promise<{ accepting_new_work: boolean }>;
  upgradePlan(role: WorkspaceRole, tier: PlanTierId): Promise<PlanState>;
  earnings(role: WorkspaceRole): Promise<EarningsSummary>;
  changePayoutAccount(
    role: WorkspaceRole,
    input: { bank_name: string; account_number: string; account_name: string },
    proof: { password: string },
  ): Promise<PayoutAccount>;
  invoices(role: WorkspaceRole): Promise<Invoice[]>;
  createInvoice(role: WorkspaceRole, draft: Omit<Invoice, "id" | "number" | "issued_at">): Promise<Invoice>;
  customers(role: WorkspaceRole): Promise<CustomerRecord[]>;
  reviews(role: WorkspaceRole): Promise<SellerReview[]>;
  replyToReview(role: WorkspaceRole, id: string, reply: string): Promise<SellerReview>;
  reportReview(role: WorkspaceRole, id: string): Promise<SellerReview>;
}

export interface ProRepo {
  leads(): Promise<Lead[]>;
  lead(id: string): Promise<Lead | null>;
  declineLead(id: string, reason: string): Promise<Lead>;
  sendQuote(draft: QuoteDraft): Promise<{ id: string; total_kobo: number }>;
  bookings(): Promise<ProBooking[]>;
  booking(id: string): Promise<ProBooking | null>;
  advanceBooking(
    id: string,
    status: ProBookingStatus,
    options?: { shared_location?: boolean; after_photos?: string[] },
  ): Promise<ProBooking>;
  services(): Promise<ServiceItem[]>;
  saveService(input: ServiceItem): Promise<ServiceItem>;
  packages(): Promise<ProfessionalPackage[]>;
  savePackage(input: ProfessionalPackage): Promise<ProfessionalPackage>;
  portfolio(): Promise<PortfolioItem[]>;
  reorderPortfolio(ids: string[]): Promise<PortfolioItem[]>;
  addPortfolio(input: { title: string; note: string; image: string }): Promise<PortfolioItem>;
  removePortfolio(id: string): Promise<PortfolioItem[]>;
  availability(): Promise<AvailabilityState>;
  saveAvailability(input: AvailabilityState): Promise<AvailabilityState>;
  analytics(period: Period): Promise<ProAnalytics>;
}

export interface StoreRepo {
  products(): Promise<SellerProduct[]>;
  product(id: string): Promise<SellerProduct | null>;
  saveProduct(input: SellerProduct): Promise<SellerProduct>;
  deleteProduct(id: string): Promise<void>;
  adjustStock(id: string, stock: number): Promise<SellerProduct>;
  importRows(rows: BulkRow[]): Promise<{ imported: number; skipped: number; products: SellerProduct[] }>;
  orders(): Promise<SellerOrder[]>;
  order(id: string): Promise<SellerOrder | null>;
  setOrderStatus(id: string, status: StoreOrderStatus): Promise<SellerOrder>;
  deals(): Promise<SellerDeal[]>;
  saveDeal(input: SellerDeal): Promise<SellerDeal>;
  profile(): Promise<StoreProfile>;
  saveProfile(input: StoreProfile): Promise<StoreProfile>;
}

export interface RentalManageRepo {
  items(): Promise<ManagedRental[]>;
  item(id: string): Promise<ManagedRental | null>;
  saveItem(input: ManagedRental): Promise<ManagedRental>;
  blocks(): Promise<CalendarBlock[]>;
  /** Blocks a whole date range for one item, or clears it. */
  blockDates(input: { item_id: string; from: string; to: string; label: string }): Promise<CalendarBlock[]>;
  unblockDates(id: string): Promise<CalendarBlock[]>;
  requests(): Promise<RentalRequest[]>;
  decideRequest(id: string, decision: "approve" | "decline"): Promise<RentalRequest>;
  rentals(): Promise<ActiveRental[]>;
  captureEvidence(
    id: string,
    phase: "handover" | "return",
    evidence: RentalEvidence,
  ): Promise<ActiveRental>;
  submitClaim(input: { rental_id: string; lines: DepositClaim["lines"]; note: string }): Promise<DepositClaim>;
}

export interface SpaceManageRepo {
  spaces(): Promise<ManagedSpace[]>;
  space(id: string): Promise<ManagedSpace | null>;
  saveSpace(input: ManagedSpace): Promise<ManagedSpace>;
  days(spaceId: string, month: string): Promise<SpaceDay[]>;
  setDay(input: { space_id: string; date: string; price_kobo: number | null; blocked: boolean }): Promise<SpaceDay[]>;
  reservations(): Promise<SpaceReservation[]>;
  setReservationStatus(
    id: string,
    status: SpaceReservation["status"],
  ): Promise<SpaceReservation>;
  releaseDeposit(id: string): Promise<SpaceReservation>;
  enquiries(): Promise<SpaceEnquiry[]>;
  answerEnquiry(id: string): Promise<SpaceEnquiry>;
}

export interface BusinessManageRepo {
  place(): Promise<ClaimedPlace>;
  savePlace(input: ClaimedPlace): Promise<ClaimedPlace>;
  reviews(): Promise<VisitorReview[]>;
  replyToReview(id: string, reply: string): Promise<VisitorReview>;
  deals(): Promise<SellerDeal[]>;
  saveDeal(input: SellerDeal): Promise<SellerDeal>;
}


/* ------------------------------------------------------------------- admin */

export type AdminActor = { actor: string; role: StaffRole };

export interface AdminRepo {
  /** `range` selects the window for every KPI; the response echoes it back. */
  dashboard(range?: AdminRange): Promise<AdminDashboard>;
  users(params: AdminListParams): Promise<AdminPage<AdminUser>>;
  user(id: string): Promise<{
    user: AdminUser;
    sessions: AdminSession[];
    activity: AdminActivityEntry[];
  } | null>;
  updateUserStatus(
    input: AdminActor & { id: string; status: AdminUser["status"]; reason: string },
  ): Promise<AdminUser>;
  resetMfa(input: AdminActor & { id: string; reason: string }): Promise<AdminUser>;
  recommendBan(input: AdminActor & { id: string; reason: string }): Promise<AdminUser>;

  verificationCases(params: AdminListParams): Promise<AdminPage<VerificationCase>>;
  verificationCase(id: string): Promise<VerificationCase | null>;
  logDocumentView(
    input: AdminActor & { case_id: string; document_id: string; reason: string },
  ): Promise<{ logged: true; at: string }>;
  decideVerification(
    input: AdminActor & { id: string; decision: "approve" | "reject"; reason: string },
  ): Promise<VerificationCase>;

  claims(params: AdminListParams): Promise<AdminPage<BusinessClaim>>;
  decideClaim(
    input: AdminActor & { id: string; decision: "approve" | "reject"; reason: string; call_verified: boolean },
  ): Promise<BusinessClaim>;

  listings(params: AdminListParams): Promise<AdminPage<AdminListing>>;
  removeListing(input: AdminActor & { id: string; reason: string }): Promise<AdminListing>;
  restoreListing(input: AdminActor & { id: string; reason: string }): Promise<AdminListing>;

  transactions(params: AdminListParams): Promise<AdminPage<AdminTransaction>>;
  forceTransactionState(
    input: AdminActor & { id: string; status: string; reason: string },
  ): Promise<AdminTransaction>;

  payments(params: AdminListParams): Promise<AdminPage<AdminPayment>>;
  payment(id: string): Promise<AdminPayment | null>;
  refunds(params: AdminListParams): Promise<AdminPage<RefundRequest>>;
  decideRefund(
    input: AdminActor & { id: string; decision: "approve" | "reject"; amount_kobo?: number; reason: string },
  ): Promise<RefundRequest>;

  payTransactions(params: AdminListParams): Promise<AdminPage<PayTransaction>>;
  requeryPay(input: AdminActor & { id: string; reason: string }): Promise<PayTransaction>;
  refundPay(input: AdminActor & { id: string; reason: string }): Promise<PayTransaction>;
  reconciliation(): Promise<{
    rows: ReconciliationRow[];
    wallet: {
      provider: string;
      balance_kobo: number;
      low_balance_threshold_kobo: number;
      last_settled_at: string;
      pending_settlement_kobo: number;
    };
  }>;

  reportedReviews(params: AdminListParams): Promise<AdminPage<ReportedReview>>;
  decideReview(
    input: AdminActor & { id: string; decision: "keep" | "remove"; reason: string },
  ): Promise<ReportedReview>;

  disputes(params: AdminListParams): Promise<AdminPage<DisputeCase>>;
  dispute(id: string): Promise<DisputeCase | null>;
  assignDispute(input: AdminActor & { id: string; assignee: string | null }): Promise<DisputeCase>;
  accessDisputeMessages(
    input: AdminActor & { id: string; reason: string },
  ): Promise<{ messages: DisputeCase["messages"]; reason: string; at: string }>;
  decideDispute(
    input: AdminActor & { id: string; outcome: string; note: string; amount_kobo: number },
  ): Promise<DisputeCase>;

  reports(params: AdminListParams): Promise<AdminPage<FraudReport>>;
  decideReport(
    input: AdminActor & { id: string; status: FraudReport["status"]; reason: string },
  ): Promise<FraudReport>;

  tickets(params: AdminListParams): Promise<AdminPage<SupportTicket>>;
  ticket(id: string): Promise<SupportTicket | null>;
  replyTicket(input: AdminActor & { id: string; body: string }): Promise<SupportTicket>;
  addTicketNote(input: AdminActor & { id: string; body: string }): Promise<SupportTicket>;
  setTicketStatus(
    input: AdminActor & { id: string; status: SupportTicket["status"] },
  ): Promise<SupportTicket>;

  places(params: AdminListParams): Promise<AdminPage<AdminPlace>>;
  savePlace(input: AdminActor & { place: AdminPlace }): Promise<AdminPlace>;
  categories(): Promise<AdminCategory[]>;
  saveCategory(input: AdminActor & { category: AdminCategory }): Promise<AdminCategory>;
  reorderCategories(input: AdminActor & { ids: string[] }): Promise<AdminCategory[]>;
  cities(): Promise<AdminCityRecord[]>;
  saveCity(input: AdminActor & { city: AdminCityRecord }): Promise<AdminCityRecord>;

  plans(): Promise<AdminPlan[]>;
  savePlan(input: AdminActor & { plan: AdminPlan }): Promise<AdminPlan>;

  integrityEvents(userId?: string): Promise<IntegrityEvent[]>;
  addIntegrityEvent(
    input: AdminActor & { user_id: string; delta: number; reason: string; decision_ref: string },
  ): Promise<IntegrityEvent>;

  promotions(params: AdminListParams): Promise<AdminPage<PromotionSubmission>>;
  decidePromotion(
    input: AdminActor & { id: string; decision: "approve" | "reject"; reason: string },
  ): Promise<PromotionSubmission>;

  communityPosts(params: AdminListParams): Promise<AdminPage<CommunityPost>>;
  moderatePost(
    input: AdminActor & { id: string; status: CommunityPost["status"]; reason: string },
  ): Promise<CommunityPost>;

  agents(): Promise<AgentRecord[]>;
  saveAgent(input: AdminActor & { agent: AgentRecord }): Promise<AgentRecord>;

  flags(): Promise<FeatureFlag[]>;
  saveFlag(input: AdminActor & { flag: FeatureFlag; reason: string }): Promise<FeatureFlag>;

  freeTier(): Promise<FreeTierMetric[]>;
  audit(params: AdminListParams): Promise<AdminPage<AuditEntry>>;
}
