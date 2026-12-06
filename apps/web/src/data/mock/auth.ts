import type {
  AuthAccount,
  AuthChallenge,
  AuthFailureCode,
  AuthPurpose,
  AuthRepo,
  AuthSession,
  BankOption,
  ClaimablePlace,
  DeviceSession,
  OnboardingDraft,
  OnboardingRepo,
  OnboardingRole,
  PasskeySummary,
  SignUpProfile,
} from "../types";
import { AuthError } from "../types";
import { DEMO_NOW } from "./random";
import { PLACES } from "./seed";

/* -------------------------------------------------------------------------- */
/* Storage                                                                    */
/* -------------------------------------------------------------------------- */

const KEYS = {
  accounts: "proximart.auth.accounts.v2",
  session: "proximart.auth.session.v2",
  challenges: "proximart.auth.challenges.v2",
  attempts: "proximart.auth.attempts.v2",
  devices: "proximart.auth.devices.v2",
  drafts: "proximart.onboarding.v2",
} as const;

/** The one code that always works in the demo. It is printed in the UI. */
export const DEMO_OTP = "123456";

/** Accounts that exist to exercise the unhappy paths. */
const FAILING_EMAIL = "fail@test.com";
const FAILING_PHONE = "08000000000";

const isBrowser = () => typeof window !== "undefined";

function read<T>(key: string, fallback: T): T {
  if (!isBrowser()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or quota. The demo still works for this document because
    // every read falls back to the seeded defaults.
  }
}

function remove(key: string): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Auth is a round trip. Long enough to see a spinner, short enough to test. */
function wait<T>(value: T, ms = 380): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), ms);
  });
}

function fail(
  code: AuthFailureCode,
  message: string,
  options: { retryAfterSeconds?: number; attemptsLeft?: number } = {},
): never {
  throw new AuthError(code, message, options);
}

const nowIso = () => new Date().toISOString();

/* -------------------------------------------------------------------------- */
/* Accounts                                                                   */
/* -------------------------------------------------------------------------- */

type StoredAccount = AuthAccount & { password: string | null };

const SEED_ACCOUNTS: StoredAccount[] = [
  {
    id: "acc_ada",
    full_name: "Ada Bassey",
    phone: "08031234567",
    email: "ada@proximart.demo",
    password: "Proximart123",
    role: "customer",
    city_slug: "calabar",
    area_slug: "marian",
    uses: ["find"],
    created_at: "2025-03-04T10:00:00.000Z",
  },
  {
    id: "acc_emeka",
    full_name: "Emeka Nwosu",
    phone: "08032223333",
    email: "emeka@proximart.demo",
    password: "Proximart123",
    role: "professional",
    city_slug: "calabar",
    area_slug: "efut",
    uses: ["offer_services", "find"],
    created_at: "2025-01-18T09:30:00.000Z",
  },
  {
    id: "acc_zainab",
    full_name: "Zainab Bello",
    phone: "08037654321",
    email: "zainab@proximart.demo",
    password: "Proximart123",
    role: "vendor",
    city_slug: "calabar",
    area_slug: "marian",
    uses: ["sell_products", "find"],
    created_at: "2024-11-02T08:00:00.000Z",
  },
  {
    id: "acc_iboro",
    full_name: "Iboro Etim",
    phone: "08055443322",
    email: "iboro@proximart.demo",
    password: "Proximart123",
    role: "rental_owner",
    city_slug: "calabar",
    area_slug: "marian",
    uses: ["rent_out", "find"],
    created_at: "2025-02-11T10:00:00.000Z",
  },
  {
    id: "acc_nneka",
    full_name: "Nneka Okon",
    phone: "08099887766",
    email: "nneka@proximart.demo",
    password: "Proximart123",
    role: "space_owner",
    city_slug: "calabar",
    area_slug: "state-housing",
    uses: ["list_space", "find"],
    created_at: "2025-04-19T09:00:00.000Z",
  },
  {
    id: "acc_bassey",
    full_name: "Bassey Effiong",
    phone: "08023456789",
    email: "bassey@proximart.demo",
    password: "Proximart123",
    role: "business_owner",
    city_slug: "calabar",
    area_slug: "bogobiri",
    uses: ["run_business", "list_business", "find"],
    created_at: "2025-06-01T09:00:00.000Z",
  },
];

function accounts(): StoredAccount[] {
  const stored = read<StoredAccount[]>(KEYS.accounts, []);
  return stored.length > 0 ? stored : SEED_ACCOUNTS;
}

function saveAccounts(next: StoredAccount[]): void {
  write(KEYS.accounts, next);
}

function publicAccount(account: StoredAccount): AuthAccount {
  const { password: _password, ...rest } = account;
  void _password;
  return rest;
}

function findByPhone(phone: string): StoredAccount | undefined {
  const digits = phone.replace(/\D/g, "");
  return accounts().find((account) => account.phone?.replace(/\D/g, "") === digits);
}

function findByEmail(email: string): StoredAccount | undefined {
  const clean = email.trim().toLowerCase();
  return accounts().find((account) => account.email?.toLowerCase() === clean);
}

/* -------------------------------------------------------------------------- */
/* Challenges and rate limits                                                 */
/* -------------------------------------------------------------------------- */

type StoredChallenge = AuthChallenge & {
  code: string;
  destination_raw: string;
  locked_until: number | null;
};

type AttemptMap = Record<string, { count: number; locked_until: number | null }>;

const RESEND_SECONDS = 30;
const MAX_CODE_ATTEMPTS = 5;
const MAX_PASSWORD_ATTEMPTS = 5;
const LOCK_SECONDS = 15 * 60;

function challenges(): StoredChallenge[] {
  return read<StoredChallenge[]>(KEYS.challenges, []);
}

function saveChallenges(next: StoredChallenge[]): void {
  write(KEYS.challenges, next);
}

function attempts(): AttemptMap {
  return read<AttemptMap>(KEYS.attempts, {});
}

function bumpAttempt(key: string, limit: number, lockSeconds = LOCK_SECONDS): AttemptMap {
  const all = attempts();
  const current = all[key] ?? { count: 0, locked_until: null };
  const nextCount = current.count + 1;
  const next: AttemptMap = {
    ...all,
    [key]:
      nextCount >= limit
        ? { count: nextCount, locked_until: Date.now() + lockSeconds * 1000 }
        : { count: nextCount, locked_until: null },
  };
  write(KEYS.attempts, next);
  return next;
}

function clearAttempts(key: string): void {
  const all = attempts();
  if (!(key in all)) return;
  delete all[key];
  write(KEYS.attempts, all);
}

function lockRemaining(key: string): number {
  const entry = attempts()[key];
  if (!entry?.locked_until) return 0;
  return Math.max(0, Math.ceil((entry.locked_until - Date.now()) / 1000));
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length !== 11) return phone;
  return `${digits.slice(0, 4)} ••• ${digits.slice(7)}`;
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}•••@${domain}`;
}

function issueChallenge(input: {
  purpose: AuthPurpose;
  channel: "phone" | "email";
  destinationRaw: string;
}): StoredChallenge {
  const challenge: StoredChallenge = {
    id: `ch_${crypto.randomUUID()}`,
    purpose: input.purpose,
    channel: input.channel,
    destination:
      input.channel === "phone" ? maskPhone(input.destinationRaw) : maskEmail(input.destinationRaw),
    destination_raw: input.destinationRaw,
    code: DEMO_OTP,
    resend_available_at: new Date(Date.now() + RESEND_SECONDS * 1000).toISOString(),
    expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    attempts_left: MAX_CODE_ATTEMPTS,
    locked_until: null,
  };
  const others = challenges().filter((entry) => entry.purpose !== input.purpose);
  saveChallenges([...others, challenge]);
  return challenge;
}

function toPublicChallenge(challenge: StoredChallenge): AuthChallenge {
  const { code: _code, destination_raw: _raw, locked_until: _lock, ...rest } = challenge;
  void _code;
  void _raw;
  void _lock;
  return rest;
}

function checkCode(challengeId: string, code: string): StoredChallenge {
  const all = challenges();
  const challenge = all.find((entry) => entry.id === challengeId);
  if (!challenge) {
    fail("code_expired", "That code has expired. Ask for a new one.");
  }
  if (challenge.locked_until && Date.now() < challenge.locked_until) {
    const seconds = Math.ceil((challenge.locked_until - Date.now()) / 1000);
    fail(
      "rate_limited",
      `Too many attempts. Try again in ${Math.ceil(seconds / 60)} minutes.`,
      { retryAfterSeconds: seconds },
    );
  }
  if (new Date(challenge.expires_at).getTime() < Date.now()) {
    fail("code_expired", "That code has expired. Ask for a new one.");
  }
  if (code.replace(/\D/g, "") !== challenge.code) {
    const attemptsLeft = Math.max(0, challenge.attempts_left - 1);
    const locked = attemptsLeft === 0 ? Date.now() + LOCK_SECONDS * 1000 : null;
    saveChallenges(
      all.map((entry) =>
        entry.id === challengeId
          ? { ...entry, attempts_left: attemptsLeft, locked_until: locked }
          : entry,
      ),
    );
    if (attemptsLeft === 0) {
      fail("rate_limited", "Too many attempts. Try again in 15 minutes.", {
        retryAfterSeconds: LOCK_SECONDS,
      });
    }
    fail("wrong_code", "That code is not right. Check the SMS and try again.", { attemptsLeft });
  }
  return challenge;
}

/* -------------------------------------------------------------------------- */
/* Session                                                                    */
/* -------------------------------------------------------------------------- */

function createSession(account: StoredAccount): AuthSession {
  const session: AuthSession = {
    account: publicAccount(account),
    access_token: `demo_${crypto.randomUUID()}`,
    issued_at: nowIso(),
  };
  write(KEYS.session, session);
  const devices = read<DeviceSession[]>(KEYS.devices, seedDevices());
  write(
    KEYS.devices,
    devices.map((device) =>
      device.current ? { ...device, last_active_at: nowIso() } : device,
    ),
  );
  return session;
}

function seedDevices(): DeviceSession[] {
  return [
    {
      id: "dev_current",
      device: "This device",
      browser: "Chrome on Android",
      city: "Calabar",
      last_active_at: DEMO_NOW,
      current: true,
    },
    {
      id: "dev_laptop",
      device: "MacBook Air",
      browser: "Safari 18",
      city: "Uyo",
      last_active_at: "2026-12-04T18:20:00.000Z",
      current: false,
    },
    {
      id: "dev_old",
      device: "Tecno Spark",
      browser: "Chrome 128",
      city: "Calabar",
      last_active_at: "2026-11-21T07:05:00.000Z",
      current: false,
    },
  ];
}

function requireSession(): AuthSession {
  const session = read<AuthSession | null>(KEYS.session, null);
  if (!session) fail("account_not_found", "Sign in first, then try again.");
  return session;
}

/* -------------------------------------------------------------------------- */
/* Password rules — same three requirements the form shows                    */
/* -------------------------------------------------------------------------- */

export function passwordProblem(password: string): string | null {
  if (password.length < 8) return "Use at least 8 characters.";
  if (!/\d/.test(password)) return "Add a number so the password is harder to guess.";
  if (!/[A-Za-z]/.test(password)) return "Add a letter so the password is easier to remember.";
  return null;
}

/* -------------------------------------------------------------------------- */
/* Auth repo                                                                  */
/* -------------------------------------------------------------------------- */

export const mockAuthRepo: AuthRepo = {
  async startPhoneSignUp(phone) {
    if (phone === FAILING_PHONE) {
      return wait(null).then(() =>
        fail("delivery_failed", "We could not send a code to that number. Check it, or use email."),
      );
    }
    if (findByPhone(phone)) {
      return wait(null).then(() =>
        fail("phone_in_use", "That number already has an account. Sign in instead."),
      );
    }
    return wait(toPublicChallenge(issueChallenge({ purpose: "sign_up", channel: "phone", destinationRaw: phone })));
  },

  async startEmailSignUp(email, password) {
    if (email.trim().toLowerCase() === FAILING_EMAIL) {
      return wait(null).then(() =>
        fail("delivery_failed", "We could not send an email to that address. Try another one."),
      );
    }
    if (findByEmail(email)) {
      return wait(null).then(() =>
        fail("email_in_use", "That email already has an account. Sign in instead."),
      );
    }
    const problem = passwordProblem(password);
    if (problem) return wait(null).then(() => fail("weak_password", problem));
    return wait(toPublicChallenge(issueChallenge({ purpose: "sign_up", channel: "email", destinationRaw: email })));
  },

  async startGoogleSignUp() {
    return wait(createSession(accounts()[0] ?? SEED_ACCOUNTS[0]!), 600);
  },

  async verifyCode(challengeId, code) {
    const challenge = checkCode(challengeId, code);
    clearAttempts(`code:${challengeId}`);
    saveChallenges(challenges().filter((entry) => entry.id !== challengeId));
    return wait({ sign_up_token: `signup_${challenge.id}` });
  },

  async resendCode(challengeId) {
    const all = challenges();
    const existing = all.find((entry) => entry.id === challengeId);
    if (!existing) fail("code_expired", "That code has expired. Start again.");
    if (new Date(existing.resend_available_at).getTime() > Date.now()) {
      fail("rate_limited", "Wait a moment before asking for another code.");
    }
    return wait(
      toPublicChallenge(
        issueChallenge({
          purpose: existing.purpose,
          channel: existing.channel,
          destinationRaw: existing.destination_raw,
        }),
      ),
    );
  },

  async completeSignUp(input) {
    const existingAccounts = accounts();
    const phone = input.phone ?? null;
    const email = input.email ?? null;
    if (phone && findByPhone(phone)) {
      fail("phone_in_use", "That number already has an account. Sign in instead.");
    }
    if (email && findByEmail(email)) {
      fail("email_in_use", "That email already has an account. Sign in instead.");
    }

    const account: StoredAccount = {
      id: `acc_${crypto.randomUUID()}`,
      full_name: input.profile.first_name.trim(),
      phone,
      email,
      password: input.password,
      role:
        input.profile.uses.some((use) =>
          ["offer_services", "sell_products", "rent_out", "list_space", "list_business"].includes(use),
        )
          ? "professional"
          : "customer",
      city_slug: input.profile.city_slug,
      area_slug: input.profile.area_slug,
      uses: input.profile.uses,
      created_at: nowIso(),
    };
    saveAccounts([...existingAccounts, account]);
    return wait(createSession(account), 520);
  },

  async signInWithPassword(email, password) {
    const key = `password:${email.trim().toLowerCase()}`;
    const locked = lockRemaining(key);
    if (locked > 0) {
      fail("rate_limited", "Too many attempts. For your safety, wait 15 minutes or reset your password.", {
        retryAfterSeconds: locked,
      });
    }
    if (email.trim().toLowerCase() === FAILING_EMAIL) {
      return wait(null).then(() =>
        fail("network", "We could not reach the server. Check your connection and try again."),
      );
    }
    const account = findByEmail(email);
    if (!account || account.password !== password) {
      const map = bumpAttempt(key, MAX_PASSWORD_ATTEMPTS);
      const count = map[key]?.count ?? 1;
      if (count >= MAX_PASSWORD_ATTEMPTS) {
        fail("rate_limited", "Too many attempts. For your safety, wait 15 minutes or reset your password.", {
          retryAfterSeconds: LOCK_SECONDS,
        });
      }
      fail("wrong_password", "That email and password do not match. Try again, or reset the password.", {
        attemptsLeft: MAX_PASSWORD_ATTEMPTS - count,
      });
    }
    clearAttempts(key);
    return wait(createSession(account), 520);
  },

  async startPhoneSignIn(phone) {
    if (phone === FAILING_PHONE) {
      return wait(null).then(() =>
        fail("delivery_failed", "We could not send a code to that number. Check it and try again."),
      );
    }
    if (!findByPhone(phone)) {
      return wait(null).then(() =>
        fail("account_not_found", "We have not seen that number before. Create an account in under a minute."),
      );
    }
    return wait(toPublicChallenge(issueChallenge({ purpose: "sign_in", channel: "phone", destinationRaw: phone })));
  },

  async verifySignInCode(challengeId, code) {
    checkCode(challengeId, code);
    const challenge = challenges().find((entry) => entry.id === challengeId);
    const account = challenge ? findByPhone(challenge.destination_raw) : undefined;
    if (!account) fail("account_not_found", "That account no longer exists. Create a new one.");
    saveChallenges(challenges().filter((entry) => entry.id !== challengeId));
    return wait(createSession(account), 420);
  },

  async signInWithGoogle() {
    const account = findByEmail("ada@proximart.demo") ?? SEED_ACCOUNTS[0]!;
    return wait(createSession(account), 700);
  },

  async signInWithPasskey() {
    if (!mockAuthRepo.isPasskeySupported()) {
      fail("passkey_unavailable", "This browser cannot use passkeys yet. Use a code or your password.");
    }
    const account = SEED_ACCOUNTS[0]!;
    return wait(createSession(account), 650);
  },

  isPasskeySupported() {
    return isBrowser() && typeof window.PublicKeyCredential !== "undefined";
  },

  async requestPasswordReset(email) {
    if (email.trim().toLowerCase() === FAILING_EMAIL) {
      return wait(null).then(() =>
        fail("delivery_failed", "We could not send an email to that address. Try another one."),
      );
    }
    if (!findByEmail(email)) {
      // Never confirm whether an address has an account.
      return wait(
        toPublicChallenge(
          issueChallenge({ purpose: "reset_password", channel: "email", destinationRaw: email }),
        ),
      );
    }
    return wait(
      toPublicChallenge(
        issueChallenge({ purpose: "reset_password", channel: "email", destinationRaw: email }),
      ),
    );
  },

  async verifyResetCode(challengeId, code) {
    checkCode(challengeId, code);
    return wait(undefined, 320);
  },

  async resetPassword(challengeId, code, newPassword) {
    const problem = passwordProblem(newPassword);
    if (problem) fail("weak_password", problem);
    checkCode(challengeId, code);
    const challenge = challenges().find((entry) => entry.id === challengeId);
    if (!challenge) fail("code_expired", "That code has expired. Start again.");
    const account = findByEmail(challenge.destination_raw);
    if (!account) {
      // The address had no account; the reset still "works" and signs nobody in.
      return wait(null).then(() =>
        fail("account_not_found", "There is no account for that email. Create one instead."),
      );
    }
    saveAccounts(
      accounts().map((entry) =>
        entry.id === account.id ? { ...entry, password: newPassword } : entry,
      ),
    );
    saveChallenges(challenges().filter((entry) => entry.id !== challengeId));
    clearAttempts(`password:${challenge.destination_raw}`);
    return wait(createSession({ ...account, password: newPassword }), 480);
  },

  async getSession() {
    return wait(read<AuthSession | null>(KEYS.session, null), 60);
  },

  async signOut() {
    remove(KEYS.session);
    return wait(undefined, 120);
  },

  async listSessions() {
    requireSession();
    return wait(read<DeviceSession[]>(KEYS.devices, seedDevices()), 200);
  },

  async revokeSession(id) {
    requireSession();
    const next = read<DeviceSession[]>(KEYS.devices, seedDevices()).filter(
      (device) => device.id !== id,
    );
    write(KEYS.devices, next);
    return wait(next, 240);
  },

  async revokeOtherSessions() {
    requireSession();
    const next = read<DeviceSession[]>(KEYS.devices, seedDevices()).filter((device) => device.current);
    write(KEYS.devices, next);
    return wait(next, 300);
  },

  async changePassword(currentPassword, newPassword) {
    const session = requireSession();
    const account = accounts().find((entry) => entry.id === session.account.id);
    if (!account) fail("account_not_found", "Sign in again, then change your password.");
    if (account.password !== currentPassword) {
      fail("wrong_password", "That current password is not right. Try again.");
    }
    const problem = passwordProblem(newPassword);
    if (problem) fail("weak_password", problem);
    saveAccounts(
      accounts().map((entry) => (entry.id === account.id ? { ...entry, password: newPassword } : entry)),
    );
    return wait(undefined, 380);
  },

  async startPhoneChange(newPhone) {
    const session = requireSession();
    if (newPhone === FAILING_PHONE) {
      return wait(null).then(() =>
        fail("delivery_failed", "We could not send a code to that number. Check it and try again."),
      );
    }
    const owner = findByPhone(newPhone);
    if (owner && owner.id !== session.account.id) {
      fail("phone_in_use", "That number is already on another account.");
    }
    return wait(
      toPublicChallenge(issueChallenge({ purpose: "change_phone", channel: "phone", destinationRaw: newPhone })),
    );
  },

  async confirmPhoneChange(challengeId, code) {
    const session = requireSession();
    checkCode(challengeId, code);
    const challenge = challenges().find((entry) => entry.id === challengeId);
    if (!challenge) fail("code_expired", "That code has expired. Ask for a new one.");
    const nextAccounts = accounts().map((entry) =>
      entry.id === session.account.id ? { ...entry, phone: challenge.destination_raw } : entry,
    );
    saveAccounts(nextAccounts);
    saveChallenges(challenges().filter((entry) => entry.id !== challengeId));
    const updated = nextAccounts.find((entry) => entry.id === session.account.id);
    if (!updated) fail("account_not_found", "Sign in again, then try that once more.");
    return wait(createSession(updated), 320);
  },

  async listPasskeys() {
    requireSession();
    const stored = read<PasskeySummary[] | null>("proximart.auth.passkeys.v2", null);
    return wait(stored ?? seedPasskeys(), 200);
  },

  async removePasskey(id) {
    requireSession();
    const current = read<PasskeySummary[] | null>("proximart.auth.passkeys.v2", null) ?? seedPasskeys();
    const next = current.filter((passkey) => passkey.id !== id);
    write("proximart.auth.passkeys.v2", next);
    return wait(next, 240);
  },
};

function seedPasskeys(): PasskeySummary[] {
  return [
    {
      id: "pk_phone",
      label: "This phone's fingerprint",
      created_at: "2026-09-12T11:00:00.000Z",
      last_used_at: "2026-12-05T19:40:00.000Z",
    },
  ];
}

/* -------------------------------------------------------------------------- */
/* Onboarding repo                                                            */
/* -------------------------------------------------------------------------- */

type DraftStore = Record<string, Omit<OnboardingDraft, "role">>;

function drafts(): DraftStore {
  return read<DraftStore>(KEYS.drafts, {});
}

const BANKS: BankOption[] = [
  { code: "044", name: "Access Bank" },
  { code: "063", name: "Access Bank (Diamond)" },
  { code: "035", name: "ALAT by Wema" },
  { code: "50931", name: "Bowen Microfinance Bank" },
  { code: "401", name: "Ecobank Nigeria" },
  { code: "070", name: "Fidelity Bank" },
  { code: "011", name: "First Bank of Nigeria" },
  { code: "214", name: "First City Monument Bank" },
  { code: "058", name: "Guaranty Trust Bank" },
  { code: "030", name: "Heritage Bank" },
  { code: "301", name: "Jaiz Bank" },
  { code: "082", name: "Keystone Bank" },
  { code: "526", name: "Moniepoint" },
  { code: "999992", name: "Opay" },
  { code: "076", name: "Polaris Bank" },
  { code: "101", name: "Providus Bank" },
  { code: "221", name: "Stanbic IBTC Bank" },
  { code: "068", name: "Standard Chartered" },
  { code: "232", name: "Sterling Bank" },
  { code: "100", name: "Suntrust Bank" },
  { code: "032", name: "Union Bank of Nigeria" },
  { code: "033", name: "United Bank for Africa" },
  { code: "215", name: "Unity Bank" },
  { code: "035A", name: "Wema Bank" },
  { code: "057", name: "Zenith Bank" },
  { code: "999991", name: "PalmPay" },
  { code: "50515", name: "Kuda Microfinance Bank" },
];

const TAKEN_SLUGS = new Set([
  "proximart",
  "admin",
  "support",
  "amara-beauty",
  "marian-electronics",
  "uyo-thrift",
]);

const ACCOUNT_NAMES = [
  "ADA BASSEY",
  "EMEKA NWOSU",
  "ZAINAB BELLO",
  "BLESSING OKON",
  "TUNDE OGUN",
  "IFEOMA EZE",
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

export const mockOnboardingRepo: OnboardingRepo = {
  async getDraft(role) {
    return wait(drafts()[role] ? { ...drafts()[role]!, role } : null, 120);
  },

  async saveDraft(role, step, data) {
    const draft = {
      id: `draft_${role}`,
      step,
      data,
      updated_at: nowIso(),
      completed_at: null,
    };
    write(KEYS.drafts, { ...drafts(), [role]: draft });
    // Autosave must not make typing feel slow.
    return wait({ ...draft, role }, 80);
  },

  async completeDraft(role, data) {
    const draft = {
      id: `draft_${role}`,
      step: 0,
      data,
      updated_at: nowIso(),
      completed_at: nowIso(),
    };
    write(KEYS.drafts, { ...drafts(), [role]: draft });
    return wait({ ...draft, role }, 320);
  },

  async discardDraft(role) {
    const next = drafts();
    delete next[role];
    write(KEYS.drafts, next);
    return wait(undefined, 80);
  },

  async checkStoreSlug(slug) {
    const clean = slugify(slug);
    if (clean.length < 3) {
      return wait({ available: false, suggestion: null }, 260);
    }
    const available = !TAKEN_SLUGS.has(clean);
    return wait(
      {
        available,
        suggestion: available ? null : `${clean}-${Math.abs(clean.length * 7 + 3)}`,
      },
      460,
    );
  },

  async listBanks(query) {
    const clean = query?.trim().toLowerCase() ?? "";
    const rows = clean ? BANKS.filter((bank) => bank.name.toLowerCase().includes(clean)) : BANKS;
    return wait(rows, 200);
  },

  async resolveAccount(bankCode, accountNumber) {
    const digits = accountNumber.replace(/\D/g, "");
    if (digits.length !== 10) {
      return wait(null).then(() =>
        fail("account_not_found", "A Nigerian account number is 10 digits. Check it and try again."),
      );
    }
    if (digits === "0000000000") {
      return wait(null, 520).then(() =>
        fail("account_not_found", "We could not find that account. Check the number with your bank."),
      );
    }
    const bank = BANKS.find((entry) => entry.code === bankCode);
    const seed = digits.split("").reduce((total, digit) => total + Number(digit), 0);
    const name = ACCOUNT_NAMES[seed % ACCOUNT_NAMES.length] ?? ACCOUNT_NAMES[0]!;
    return wait(
      {
        account_name: name,
        account_number: digits,
        bank_name: bank?.name ?? "Your bank",
      },
      700,
    );
  },

  async searchClaimablePlaces(query) {
    const clean = query.trim().toLowerCase();
    if (clean.length < 2) return wait([], 120);
    const rows = PLACES.filter(
      (place) =>
        place.name.toLowerCase().includes(clean) || place.address.toLowerCase().includes(clean),
    )
      .slice(0, 8)
      .map((place) => ({
        id: place.id,
        name: place.name,
        address: place.address,
        city_slug: (place.city_id === "22222222-2222-4222-8222-222222222222"
          ? "uyo"
          : "calabar") as ClaimablePlace["city_slug"],
        claimed: false,
      }));
    return wait(rows, 320);
  },
};

export type { SignUpProfile, OnboardingRole };
