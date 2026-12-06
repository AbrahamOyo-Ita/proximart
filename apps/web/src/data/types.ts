import type {
  Area,
  BillFilters,
  BillProduct,
  Booking,
  CartItem,
  City,
  CitySlug,
  Conversation,
  CursorPage,
  Deal,
  DealFilters,
  IntegrityBreakdown,
  Message,
  Notification,
  Order,
  Place,
  PlaceFilters,
  Product,
  ProductFilters,
  Professional,
  ProfessionalFilters,
  Quote,
  RentalFilters,
  RentalItem,
  Review,
  ReviewSubject,
  ServiceRequest,
  Space,
  SpaceFilters,
  Store,
  StoreFilters,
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
}

export interface StoresRepo {
  list(filters: StoreFilters): Promise<CursorPage<Store>>;
  getBySlug(slug: string): Promise<Store | null>;
}

export interface ProductsRepo {
  list(filters: ProductFilters): Promise<CursorPage<Product>>;
  listUsed(filters: UsedItemFilters): Promise<CursorPage<UsedItem>>;
  getBySlug(slug: string): Promise<Product | null>;
  getUsedBySlug(slug: string): Promise<UsedItem | null>;
  listForStore(storeId: string, limit: number): Promise<Product[]>;
}

export interface RentalsRepo {
  list(filters: RentalFilters): Promise<CursorPage<RentalItem>>;
  getBySlug(slug: string): Promise<RentalItem | null>;
}

export interface SpacesRepo {
  list(filters: SpaceFilters): Promise<CursorPage<Space>>;
  getBySlug(slug: string): Promise<Space | null>;
}

export interface PlacesRepo {
  list(filters: PlaceFilters): Promise<CursorPage<Place>>;
  getBySlug(slug: string): Promise<Place | null>;
}

export interface DealsRepo {
  list(filters: DealFilters): Promise<Deal[]>;
}

export interface BillsRepo {
  list(filters: BillFilters): Promise<BillProduct[]>;
  get(id: string): Promise<BillProduct | null>;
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
}

export interface OrdersRepo {
  listMine(): Promise<Order[]>;
}

export interface RequestsRepo {
  listMine(): Promise<ServiceRequest[]>;
  listQuotes(requestId: string): Promise<Quote[]>;
}

export interface ConversationsRepo {
  list(): Promise<Conversation[]>;
  listMessages(conversationId: string): Promise<Message[]>;
}

export interface NotificationsRepo {
  list(): Promise<Notification[]>;
  unreadCount(): Promise<number>;
}

export interface Repositories {
  auth: AuthRepo;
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
