import { formatDateDisplay } from "../../utils/dateFormat.js";

export const DEFAULT_SUBSCRIPTION_PLANS = [
  {
    plan: "monthly",
    name: "Monthly Plan",
    amount: 69900,
    amountInr: 699,
    currency: "INR",
    period: "monthly",
    interval: 1,
    razorpayPlanId: null,
    active: true,
    description: "Flexible month-to-month access for clinic queue and patient bookings.",
  },
  {
    plan: "yearly",
    name: "Yearly Plan",
    amount: 809900,
    amountInr: 8099,
    currency: "INR",
    period: "yearly",
    interval: 1,
    razorpayPlanId: null,
    active: true,
    description: "Full annual clinic coverage with uninterrupted Razorpay recurring billing.",
  },
];

const PLAN_ORDER = {
  monthly: 0,
  yearly: 1,
};

const PENDING_STATUSES = new Set(["created", "authenticated", "pending"]);

function getFallbackPlan(planKey) {
  return (
    DEFAULT_SUBSCRIPTION_PLANS.find((item) => item.plan === planKey) || {
      plan: planKey,
      name: planKey === "yearly" ? "Yearly Plan" : planKey === "monthly" ? "Monthly Plan" : String(planKey),
      amount: 0,
      amountInr: 0,
      currency: "INR",
      period: planKey,
      interval: 1,
      razorpayPlanId: null,
      active: true,
      description: "",
    }
  );
}

function normalizeSinglePlan(rawPlan, keyHint = "") {
  const raw = rawPlan && typeof rawPlan === "object" ? rawPlan : {};
  const planKey = String(raw.plan || raw.code || raw.slug || raw.key || keyHint || raw.period || "").toLowerCase();
  const fallback = getFallbackPlan(planKey);

  const amountPaise = Number.isFinite(Number(raw.amount))
    ? Number(raw.amount)
    : Number.isFinite(Number(raw.amount_paise))
    ? Number(raw.amount_paise)
    : Number.isFinite(Number(raw.amount_inr))
    ? Math.round(Number(raw.amount_inr) * 100)
    : fallback.amount;

  const amountInr = Number.isFinite(Number(raw.amount_inr))
    ? Number(raw.amount_inr)
    : amountPaise > 0
    ? Math.round(amountPaise / 100)
    : fallback.amountInr;

  return {
    id: raw.id ?? null,
    plan: planKey || fallback.plan,
    name: raw.title || raw.display_name || (typeof raw.name === "string" && raw.name !== planKey ? raw.name : fallback.name),
    amount: amountPaise,
    amountInr,
    currency: String(raw.currency || fallback.currency || "INR").toUpperCase(),
    period: String(raw.period || fallback.period || planKey).toLowerCase(),
    interval: Number.isFinite(Number(raw.interval)) && Number(raw.interval) > 0 ? Number(raw.interval) : fallback.interval,
    razorpayPlanId: raw.razorpay_plan_id || raw.razorpayPlanId || null,
    active: raw.active ?? raw.is_active ?? true,
    description: raw.description || fallback.description,
  };
}

/**
 * Normalizes GET /dr/subscription/plans or POST /dr/subscription/plans/sync responses into an ordered array.
 */
export function normalizeSubscriptionPlans(response) {
  let entries = [];

  if (Array.isArray(response)) {
    entries = response.map((item) => normalizeSinglePlan(item));
  } else if (Array.isArray(response?.plans)) {
    entries = response.plans.map((item) => normalizeSinglePlan(item));
  } else if (Array.isArray(response?.data)) {
    entries = response.data.map((item) => normalizeSinglePlan(item));
  } else if (response?.plans && typeof response.plans === "object") {
    entries = Object.entries(response.plans).map(([key, item]) => normalizeSinglePlan(item, key));
  } else if (response && typeof response === "object" && (response.monthly || response.yearly)) {
    entries = Object.entries(response)
      .filter(([, value]) => value && typeof value === "object")
      .map(([key, item]) => normalizeSinglePlan(item, key));
  }

  const activeEntries = entries.filter((item) => item.plan && item.active !== false);
  const resolved = activeEntries.length > 0 ? activeEntries : DEFAULT_SUBSCRIPTION_PLANS;

  return [...resolved].sort((first, second) => {
    const firstRank = PLAN_ORDER[first.plan] ?? 99;
    const secondRank = PLAN_ORDER[second.plan] ?? 99;
    return firstRank - secondRank || first.plan.localeCompare(second.plan);
  });
}

function normalizeSubscriptionRecord(raw) {
  if (!raw || typeof raw !== "object") return null;

  const plan = String(raw.plan || raw.subscription_plan || "").toLowerCase() || null;
  const fallback = plan ? getFallbackPlan(plan) : null;
  const amount = Number.isFinite(Number(raw.amount))
    ? Number(raw.amount)
    : Number.isFinite(Number(raw.amount_inr))
    ? Math.round(Number(raw.amount_inr) * 100)
    : fallback?.amount ?? null;
  const amountInr = Number.isFinite(Number(raw.amount_inr))
    ? Number(raw.amount_inr)
    : amount
    ? Math.round(amount / 100)
    : fallback?.amountInr ?? null;

  return {
    id: raw.id ?? null,
    plan,
    status: String(raw.status || raw.subscription_status || "unknown").toLowerCase(),
    razorpaySubscriptionId: raw.razorpay_subscription_id || raw.subscription_id || null,
    razorpayPlanId: raw.razorpay_plan_id || null,
    razorpayPaymentId: raw.razorpay_payment_id || null,
    shortUrl: raw.short_url || null,
    keyId: raw.key_id || null,
    amount,
    amountInr,
    currency: String(raw.currency || "INR").toUpperCase(),
    totalCount: raw.total_count ?? null,
    paidCount: raw.paid_count ?? null,
    remainingCount: raw.remaining_count ?? null,
    cancelAtCycleEnd: Boolean(raw.cancel_at_cycle_end),
    currentStart: raw.current_start || raw.start_at || null,
    currentEnd: raw.current_end || raw.expires_at || null,
    expiresAt: raw.expires_at || raw.current_end || null,
    cancelledAt: raw.cancelled_at || null,
    createdAt: raw.created_at || null,
  };
}

/**
 * Normalizes GET /dr/subscription response into consistent camelCase fields.
 */
export function normalizeSubscriptionOverview(response) {
  const payload =
    response?.data && typeof response.data === "object" && !("subscription_status" in response)
      ? response.data
      : response || {};

  const currentSubscription = normalizeSubscriptionRecord(payload.current_subscription);
  const rawHistory = Array.isArray(payload.subscriptions) ? payload.subscriptions : [];
  const subscriptions = rawHistory.map(normalizeSubscriptionRecord).filter(Boolean);

  const subscriptionStatus = String(
    payload.subscription_status || currentSubscription?.status || "none"
  ).toLowerCase();

  const subscriptionPlan = payload.subscription_plan
    ? String(payload.subscription_plan).toLowerCase()
    : currentSubscription?.plan || null;

  const subscriptionExpiresAt =
    payload.subscription_expires_at ||
    currentSubscription?.expiresAt ||
    currentSubscription?.currentEnd ||
    null;

  const active = Boolean(payload.active);

  return {
    subscriptionStatus,
    subscriptionPlan,
    subscriptionExpiresAt,
    active,
    currentSubscription,
    subscriptions,
  };
}

export function isSubscriptionPending(overview) {
  if (!overview || overview.active) return false;
  const status = String(overview.subscriptionStatus || overview.currentSubscription?.status || "").toLowerCase();
  return PENDING_STATUSES.has(status);
}

export function hasBlockingSubscription(overview) {
  return Boolean(overview?.active || isSubscriptionPending(overview));
}

export function formatInrAmount(amountInr) {
  const numeric = Number(amountInr);
  if (!Number.isFinite(numeric)) return "—";
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(numeric)}`;
}

export function formatPlanName(planKey) {
  if (!planKey) return "None";
  const normalized = String(planKey).toLowerCase();
  if (normalized === "monthly") return "Monthly";
  if (normalized === "yearly") return "Yearly";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

export function formatSubscriptionDate(dateValue) {
  if (!dateValue) return "—";
  return formatDateDisplay(dateValue) || String(dateValue);
}

export function getSubscriptionStatusMeta(overview) {
  if (!overview) {
    return { tone: "neutral", label: "Checking…" };
  }

  const status = String(overview.subscriptionStatus || "none").toLowerCase();

  if (overview.active) {
    if (overview.currentSubscription?.cancelAtCycleEnd) {
      return { tone: "warning", label: "Cancels at Cycle End" };
    }
    return { tone: "active", label: "Active" };
  }

  if (PENDING_STATUSES.has(status)) {
    return {
      tone: "pending",
      label: status === "authenticated" ? "Awaiting Activation" : "Payment Pending",
    };
  }

  if (status === "halted") {
    return { tone: "danger", label: "Payment Halted" };
  }

  if (status === "cancelled") {
    return { tone: "neutral", label: "Cancelled" };
  }

  if (status === "completed") {
    return { tone: "neutral", label: "Completed" };
  }

  if (status === "expired") {
    return { tone: "danger", label: "Expired" };
  }

  return { tone: "neutral", label: "No Active Plan" };
}
