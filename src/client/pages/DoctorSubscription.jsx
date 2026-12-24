import { useCallback, useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { getStoredDoctorProfile } from "../data/doctorProfile";
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  formatInrAmount,
  formatPlanName,
  formatSubscriptionDate,
  getSubscriptionStatusMeta,
  hasBlockingSubscription,
  isSubscriptionPending,
  normalizeSubscriptionOverview,
  normalizeSubscriptionPlans,
} from "../data/doctorSubscription";
import {
  cancelDoctorSubscription,
  createDoctorSubscription,
  getDoctorSubscription,
  getSubscriptionPlans,
  syncSubscriptionPlans,
  verifyDoctorSubscription,
} from "../../api";
import { openRazorpaySubscriptionCheckout } from "../../utils/razorpay";
import "../styles/DoctorPortal.css";

function getCheckoutCacheKey(doctorId) {
  return doctorId ? `drsmart-pending-checkout-${doctorId}` : "drsmart-pending-checkout";
}

function readCachedCheckout(doctorId) {
  try {
    const raw = window.sessionStorage.getItem(getCheckoutCacheKey(doctorId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeCachedCheckout(doctorId, checkout) {
  try {
    if (!checkout) {
      window.sessionStorage.removeItem(getCheckoutCacheKey(doctorId));
    } else {
      window.sessionStorage.setItem(getCheckoutCacheKey(doctorId), JSON.stringify(checkout));
    }
  } catch {
    // Ignore sessionStorage failures in restricted environments.
  }
}

export default function DoctorSubscription() {
  const [doctor] = useState(() => getStoredDoctorProfile() || { name: "Doctor", email: "", phoneNumber: "" });
  const doctorId = doctor?.id;
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const highlightedPlan = (searchParams.get("plan") || location.state?.plan || "").toLowerCase();

  const [plans, setPlans] = useState(DEFAULT_SUBSCRIPTION_PLANS);
  const [overview, setOverview] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncingPlans, setIsSyncingPlans] = useState(false);
  const [creatingPlan, setCreatingPlan] = useState("");
  const [isVerifyingPayment, setIsVerifyingPayment] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  const [totalCountInput, setTotalCountInput] = useState("");
  const [customerNotify, setCustomerNotify] = useState(true);

  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelAtCycleEnd, setCancelAtCycleEnd] = useState(true);

  const [latestCheckout, setLatestCheckout] = useState(() => readCachedCheckout(doctorId));
  const [pendingVerification, setPendingVerification] = useState(null);
  const [openedExternalCheckout, setOpenedExternalCheckout] = useState(false);

  const [statusMessage, setStatusMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const clearAlerts = useCallback(() => {
    setStatusMessage("");
    setInfoMessage("");
    setErrorMessage("");
  }, []);

  const syncCheckoutCache = useCallback((nextOverview, activeCheckout) => {
    const currentSubId = nextOverview?.currentSubscription?.razorpaySubscriptionId;
    if (!isSubscriptionPending(nextOverview)) {
      writeCachedCheckout(doctorId, null);
      setLatestCheckout(null);
      return;
    }

    if (activeCheckout) {
      writeCachedCheckout(doctorId, activeCheckout);
      setLatestCheckout(activeCheckout);
      return;
    }

    const cached = readCachedCheckout(doctorId);
    if (cached && currentSubId && cached.subscription_id && cached.subscription_id !== currentSubId) {
      writeCachedCheckout(doctorId, null);
      setLatestCheckout(null);
    }
  }, [doctorId]);

  const loadSubscriptionData = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setIsRefreshing(true);
    }

    const [plansResult, subscriptionResult] = await Promise.allSettled([
      getSubscriptionPlans(),
      getDoctorSubscription(),
    ]);

    if (plansResult.status === "fulfilled") {
      setPlans(normalizeSubscriptionPlans(plansResult.value));
    } else if (!silent) {
      setErrorMessage(plansResult.reason?.message || "Unable to load subscription plans.");
    }

    if (subscriptionResult.status === "fulfilled") {
      const normalized = normalizeSubscriptionOverview(subscriptionResult.value);
      setOverview(normalized);
      syncCheckoutCache(normalized);
      if (normalized.active) {
        setOpenedExternalCheckout(false);
      }
    } else {
      setErrorMessage(subscriptionResult.reason?.message || "Unable to load current subscription details.");
    }

    setIsLoading(false);
    setIsRefreshing(false);
  }, [syncCheckoutCache]);

  useEffect(() => {
    let active = true;

    Promise.allSettled([getSubscriptionPlans(), getDoctorSubscription()]).then(
      ([plansResult, subscriptionResult]) => {
        if (!active) return;

        if (plansResult.status === "fulfilled") {
          setPlans(normalizeSubscriptionPlans(plansResult.value));
        }

        if (subscriptionResult.status === "fulfilled") {
          const normalized = normalizeSubscriptionOverview(subscriptionResult.value);
          setOverview(normalized);
          syncCheckoutCache(normalized);
        } else {
          setErrorMessage(subscriptionResult.reason?.message || "Unable to load current subscription details.");
        }

        setIsLoading(false);
      }
    );

    return () => {
      active = false;
    };
  }, [syncCheckoutCache]);

  useEffect(() => {
    if (!openedExternalCheckout) return undefined;

    const handleReturn = () => {
      if (document.visibilityState === "visible") {
        loadSubscriptionData({ silent: true });
      }
    };

    window.addEventListener("focus", handleReturn);
    document.addEventListener("visibilitychange", handleReturn);
    return () => {
      window.removeEventListener("focus", handleReturn);
      document.removeEventListener("visibilitychange", handleReturn);
    };
  }, [openedExternalCheckout, loadSubscriptionData]);

  const handleVerifyPaymentPayload = useCallback(async (paymentPayload) => {
    setIsVerifyingPayment(true);
    setErrorMessage("");
    setInfoMessage("Verifying Razorpay payment signature…");

    try {
      const verifyResponse = await verifyDoctorSubscription(paymentPayload);
      setPendingVerification(null);
      setOpenedExternalCheckout(false);
      writeCachedCheckout(doctorId, null);
      setLatestCheckout(null);
      await loadSubscriptionData({ silent: true });
      setInfoMessage("");
      setStatusMessage(verifyResponse?.message || "Payment verified. Your clinic subscription is now active.");
    } catch (verifyError) {
      setInfoMessage("");
      setPendingVerification(paymentPayload);
      setErrorMessage(
        verifyError?.message || "Payment completed, but signature verification failed. Click Retry Verification."
      );
    } finally {
      setIsVerifyingPayment(false);
    }
  }, [doctorId, loadSubscriptionData]);

  const launchRazorpayCheckout = useCallback(async (checkout, planKey) => {
    const matchedPlan = plans.find((item) => item.plan === planKey);
    const amountLabel = checkout?.amount_inr || matchedPlan?.amountInr;
    const periodSuffix = planKey === "yearly" ? "/year" : "/month";
    const planLabel = `${formatPlanName(planKey)} Clinic Subscription${amountLabel ? ` (${formatInrAmount(amountLabel)}${periodSuffix})` : ""}`;

    try {
      await openRazorpaySubscriptionCheckout({
        checkout,
        doctor,
        planLabel,
        onSuccess: (paymentResponse) => {
          handleVerifyPaymentPayload({
            razorpay_payment_id: paymentResponse.razorpay_payment_id,
            razorpay_subscription_id: paymentResponse.razorpay_subscription_id || checkout.subscription_id,
            razorpay_signature: paymentResponse.razorpay_signature,
          });
        },
        onFailure: (failureEvent) => {
          const failureReason =
            failureEvent?.error?.description ||
            failureEvent?.error?.reason ||
            "Razorpay payment did not complete.";
          setInfoMessage("");
          setErrorMessage(`${failureReason} You can retry payment or cancel the pending checkout.`);
          loadSubscriptionData({ silent: true });
        },
        onDismiss: () => {
          setInfoMessage("Checkout closed before payment completion. You can resume payment or cancel the pending checkout below.");
          loadSubscriptionData({ silent: true });
        },
      });
    } catch (checkoutError) {
      setInfoMessage("");
      if (checkout?.short_url) {
        setErrorMessage(`${checkoutError.message} You can complete payment using the hosted Razorpay link below.`);
      } else {
        setErrorMessage(checkoutError.message || "Unable to open Razorpay Checkout.");
      }
    }
  }, [doctor, handleVerifyPaymentPayload, loadSubscriptionData, plans]);

  async function handleSyncPlans() {
    clearAlerts();
    setIsSyncingPlans(true);

    try {
      const response = await syncSubscriptionPlans();
      const hasPlansInResponse =
        Array.isArray(response) ||
        Array.isArray(response?.plans) ||
        Array.isArray(response?.data) ||
        Boolean(response?.monthly || response?.yearly || response?.plans?.monthly || response?.plans?.yearly);

      if (hasPlansInResponse) {
        setPlans(normalizeSubscriptionPlans(response));
      } else {
        const refreshedPlans = await getSubscriptionPlans();
        setPlans(normalizeSubscriptionPlans(refreshedPlans));
      }

      setStatusMessage(response?.message || "Razorpay subscription plans synced successfully.");
    } catch (syncError) {
      setErrorMessage(syncError?.message || "Unable to sync plans with Razorpay.");
    } finally {
      setIsSyncingPlans(false);
    }
  }

  async function handleSubscribe(planKey) {
    clearAlerts();
    setShowCancelConfirm(false);

    const trimmedTotal = totalCountInput.trim();
    if (trimmedTotal) {
      const parsedCount = Number(trimmedTotal);
      if (!Number.isInteger(parsedCount) || parsedCount < 1 || parsedCount > 120) {
        setErrorMessage("Billing cycles (total_count) must be a whole number between 1 and 120.");
        return;
      }
    }

    setCreatingPlan(planKey);
    try {
      const response = await createDoctorSubscription({
        plan: planKey,
        total_count: trimmedTotal ? Number(trimmedTotal) : undefined,
        customer_notify: customerNotify,
      });

      const checkout = response?.checkout || response?.data?.checkout || {
        key_id: response?.key_id,
        subscription_id: response?.subscription?.razorpay_subscription_id || response?.subscription_id,
        short_url: response?.subscription?.short_url || response?.short_url,
        amount: response?.subscription?.amount,
        amount_inr: response?.subscription?.amount_inr,
        currency: response?.subscription?.currency || "INR",
      };

      const refreshed = await getDoctorSubscription().catch(() => null);
      if (refreshed) {
        const normalized = normalizeSubscriptionOverview(refreshed);
        setOverview(normalized);
        syncCheckoutCache(normalized, checkout);
      } else {
        writeCachedCheckout(doctorId, checkout);
        setLatestCheckout(checkout);
      }

      setInfoMessage("Subscription checkout created. Complete payment in Razorpay to activate your plan.");
      await launchRazorpayCheckout(checkout, planKey);
    } catch (createError) {
      if (createError?.status === 409) {
        setErrorMessage(
          createError.message || "You already have an active or pending subscription. Manage or cancel it below first."
        );
        await loadSubscriptionData({ silent: true });
      } else {
        setErrorMessage(createError?.message || "Unable to create subscription checkout.");
      }
    } finally {
      setCreatingPlan("");
    }
  }

  function openCancelDialog() {
    clearAlerts();
    setCancelAtCycleEnd(Boolean(overview?.active));
    setShowCancelConfirm(true);
  }

  async function handleConfirmCancel() {
    clearAlerts();
    setIsCancelling(true);

    try {
      const response = await cancelDoctorSubscription({
        cancel_at_cycle_end: cancelAtCycleEnd,
      });

      setShowCancelConfirm(false);
      if (!cancelAtCycleEnd) {
        writeCachedCheckout(doctorId, null);
        setLatestCheckout(null);
      }

      await loadSubscriptionData({ silent: true });
      setStatusMessage(
        response?.message ||
          (cancelAtCycleEnd
            ? "Subscription scheduled for cancellation at the end of the current billing cycle."
            : "Subscription cancelled immediately.")
      );
    } catch (cancelError) {
      setErrorMessage(cancelError?.message || "Unable to cancel subscription.");
    } finally {
      setIsCancelling(false);
    }
  }

  const statusMeta = getSubscriptionStatusMeta(overview);
  const currentSub = overview?.currentSubscription;
  const isPending = isSubscriptionPending(overview);
  const isBlocked = hasBlockingSubscription(overview);

  const resumeCheckoutPayload =
    latestCheckout &&
    (!currentSub?.razorpaySubscriptionId || latestCheckout.subscription_id === currentSub.razorpaySubscriptionId)
      ? latestCheckout
      : currentSub?.razorpaySubscriptionId && currentSub?.keyId
      ? {
          key_id: currentSub.keyId,
          subscription_id: currentSub.razorpaySubscriptionId,
          short_url: currentSub.shortUrl,
          amount_inr: currentSub.amountInr,
        }
      : null;

  const resumeShortUrl = currentSub?.shortUrl || resumeCheckoutPayload?.short_url || null;

  const monthlyPlan = plans.find((item) => item.plan === "monthly");
  const yearlyPlan = plans.find((item) => item.plan === "yearly");
  const annualSavings =
    monthlyPlan && yearlyPlan && monthlyPlan.amountInr > 0 && yearlyPlan.amountInr > 0
      ? monthlyPlan.amountInr * 12 - yearlyPlan.amountInr
      : 0;

  const historyList = overview?.subscriptions || [];

  return (
    <div className="doctor-portal-page">
      <Sidebar />
      <main className="doctor-portal-main">
        <header className="doctor-portal-hero">
          <div className="doctor-portal-container">
            <div className="doctor-header-row">
              <div>
                <div className="doctor-badge">Dr Smart · Subscription &amp; Billing</div>
                <h1 className="doctor-page-title">
                  Clinic <span className="doctor-title-highlight">Subscription</span>
                </h1>
                <p className="doctor-page-subtitle">
                  Choose a Monthly or Yearly plan, complete Razorpay checkout, and manage renewals or cancellations.
                </p>
              </div>

              <div className="doctor-controls-box">
                <span className={`sub-status-pill ${statusMeta.tone}`}>
                  <span className="sub-status-dot" aria-hidden="true" />
                  {statusMeta.label}
                </span>

                <button
                  type="button"
                  className="btn-leave-refresh"
                  onClick={() => {
                    clearAlerts();
                    loadSubscriptionData();
                  }}
                  disabled={isLoading || isRefreshing}
                >
                  {isRefreshing ? "Refreshing…" : "Refresh Status"}
                </button>
              </div>
            </div>
          </div>
        </header>

        <section className="doctor-portal-container sub-page-body">
          {errorMessage && (
            <div className="dr-status-message error" role="alert">
              <span>{errorMessage}</span>
            </div>
          )}

          {infoMessage && !errorMessage && (
            <div className="dr-status-message info" role="status">
              <span>{infoMessage}</span>
            </div>
          )}

          {statusMessage && !errorMessage && (
            <div className="dr-status-message success" role="status">
              <span>{statusMessage}</span>
            </div>
          )}

          {pendingVerification && (
            <div className="sub-verify-recovery-card" role="alert">
              <div>
                <strong>Payment Verification Pending</strong>
                <p>
                  Razorpay returned payment ID <code>{pendingVerification.razorpay_payment_id}</code>. Retry signature verification to activate your subscription.
                </p>
              </div>
              <button
                type="button"
                className="btn-settings-save"
                onClick={() => handleVerifyPaymentPayload(pendingVerification)}
                disabled={isVerifyingPayment}
              >
                {isVerifyingPayment ? "Verifying…" : "Retry Verification"}
              </button>
            </div>
          )}

          {/* Current Subscription Overview */}
          <article className="doc-settings-card sub-overview-card">
            <div className="sub-card-header">
              <div>
                <h2 className="settings-section-title">Current Subscription</h2>
                <p className="settings-section-desc">
                  Live clinic subscription status synced with Razorpay billing.
                </p>
              </div>
              <span className={`sub-status-pill ${statusMeta.tone}`}>
                <span className="sub-status-dot" aria-hidden="true" />
                {statusMeta.label}
              </span>
            </div>

            {isLoading && !overview ? (
              <p className="sub-loading-note" role="status">Loading subscription status…</p>
            ) : (
              <>
                <div className="sub-overview-grid">
                  <div className="sub-meta-tile">
                    <span className="sub-meta-label">Plan</span>
                    <strong className="sub-meta-value">
                      {overview?.subscriptionPlan ? formatPlanName(overview.subscriptionPlan) : "None"}
                    </strong>
                    {currentSub?.amountInr ? (
                      <span className="sub-meta-sub">
                        {formatInrAmount(currentSub.amountInr)} {currentSub.plan === "yearly" ? "/ year" : "/ month"}
                      </span>
                    ) : null}
                  </div>

                  <div className="sub-meta-tile">
                    <span className="sub-meta-label">Status</span>
                    <strong className="sub-meta-value" style={{ textTransform: "capitalize" }}>
                      {overview?.subscriptionStatus || "none"}
                    </strong>
                    <span className="sub-meta-sub">
                      {overview?.active
                        ? currentSub?.cancelAtCycleEnd
                          ? "Auto-renewal disabled"
                          : "Access enabled"
                        : isPending
                        ? "Awaiting payment confirmation"
                        : "Subscribe below to activate"}
                    </span>
                  </div>

                  <div className="sub-meta-tile">
                    <span className="sub-meta-label">
                      {overview?.active && currentSub?.cancelAtCycleEnd ? "Access Ends" : "Expires / Next Cycle"}
                    </span>
                    <strong className="sub-meta-value">
                      {formatSubscriptionDate(overview?.subscriptionExpiresAt)}
                    </strong>
                    <span className="sub-meta-sub">
                      {currentSub?.paidCount !== null && currentSub?.totalCount
                        ? `Cycle ${currentSub.paidCount} of ${currentSub.totalCount}`
                        : "DD/MM/YYYY"}
                    </span>
                  </div>

                  <div className="sub-meta-tile">
                    <span className="sub-meta-label">Razorpay Subscription ID</span>
                    <strong className="sub-meta-value sub-mono-value">
                      {currentSub?.razorpaySubscriptionId || "—"}
                    </strong>
                    {currentSub?.razorpayPaymentId && (
                      <span className="sub-meta-sub sub-mono-value">Payment: {currentSub.razorpayPaymentId}</span>
                    )}
                  </div>
                </div>

                {isPending && (
                  <div className="sub-pending-actions-bar">
                    <div className="sub-pending-copy">
                      <strong>Checkout in progress</strong>
                      <span>
                        A {formatPlanName(overview?.subscriptionPlan)} subscription checkout is pending payment. Complete payment or cancel it before starting a different plan.
                      </span>
                    </div>

                    <div className="sub-pending-buttons">
                      {resumeCheckoutPayload?.key_id && (
                        <button
                          type="button"
                          className="btn-settings-save"
                          onClick={() => launchRazorpayCheckout(resumeCheckoutPayload, overview?.subscriptionPlan)}
                          disabled={isVerifyingPayment || isCancelling}
                        >
                          Complete Razorpay Checkout
                        </button>
                      )}

                      {resumeShortUrl && (
                        <a
                          href={resumeShortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-jump-leave"
                          onClick={() => setOpenedExternalCheckout(true)}
                        >
                          Open Razorpay Payment Link
                        </a>
                      )}

                      <button
                        type="button"
                        className="btn-sub-danger-outline"
                        onClick={openCancelDialog}
                        disabled={isCancelling || isVerifyingPayment}
                      >
                        Cancel Pending Checkout
                      </button>
                    </div>
                  </div>
                )}

                {overview?.active && !showCancelConfirm && (
                  <div className="sub-active-actions-row">
                    {currentSub?.cancelAtCycleEnd ? (
                      <span className="sub-cycle-end-note">
                        Cancellation scheduled at cycle end ({formatSubscriptionDate(overview.subscriptionExpiresAt)}).
                      </span>
                    ) : null}

                    <button
                      type="button"
                      className="btn-sub-danger-outline"
                      onClick={openCancelDialog}
                      disabled={isCancelling}
                    >
                      {currentSub?.cancelAtCycleEnd ? "Cancel Immediately Instead" : "Cancel Subscription"}
                    </button>
                  </div>
                )}

                {showCancelConfirm && (
                  <div className="sub-cancel-panel" role="region" aria-label="Confirm subscription cancellation">
                    <div className="sub-cancel-panel-header">
                      <strong>Cancel {formatPlanName(overview?.subscriptionPlan)} Subscription</strong>
                      <span>Choose when your subscription cancellation should take effect.</span>
                    </div>

                    <div className="sub-cancel-options">
                      {overview?.active && (
                        <label className={`sub-cancel-option ${cancelAtCycleEnd ? "selected" : ""}`}>
                          <input
                            type="radio"
                            name="cancelMode"
                            checked={cancelAtCycleEnd}
                            onChange={() => setCancelAtCycleEnd(true)}
                            disabled={isCancelling}
                          />
                          <div>
                            <strong>Cancel at end of billing cycle</strong>
                            <span>
                              Keep clinic access until {formatSubscriptionDate(overview?.subscriptionExpiresAt)} with no future renewals.
                            </span>
                          </div>
                        </label>
                      )}

                      <label className={`sub-cancel-option ${!cancelAtCycleEnd ? "selected" : ""}`}>
                        <input
                          type="radio"
                          name="cancelMode"
                          checked={!cancelAtCycleEnd}
                          onChange={() => setCancelAtCycleEnd(false)}
                          disabled={isCancelling}
                        />
                        <div>
                          <strong>Cancel immediately</strong>
                          <span>
                            {isPending
                              ? "Discard this pending checkout so you can select a different plan right away."
                              : "Terminate the subscription immediately."}
                          </span>
                        </div>
                      </label>
                    </div>

                    <div className="sub-cancel-actions">
                      <button
                        type="button"
                        className="btn-sub-danger"
                        onClick={handleConfirmCancel}
                        disabled={isCancelling}
                      >
                        {isCancelling ? "Cancelling…" : "Confirm Cancellation"}
                      </button>
                      <button
                        type="button"
                        className="btn-settings-edit"
                        onClick={() => setShowCancelConfirm(false)}
                        disabled={isCancelling}
                      >
                        Keep Subscription
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </article>

          {/* Available Plans */}
          <article className="doc-settings-card sub-plans-card">
            <div className="sub-card-header">
              <div>
                <h2 className="settings-section-title">Subscription Plans</h2>
                <p className="settings-section-desc">
                  Choose the billing cadence for your Dr Smart doctor portal.
                </p>
              </div>

              <button
                type="button"
                className="btn-leave-refresh"
                onClick={handleSyncPlans}
                disabled={isSyncingPlans || Boolean(creatingPlan)}
              >
                {isSyncingPlans ? "Syncing Plans…" : "Sync Razorpay Plans"}
              </button>
            </div>

            {isBlocked && (
              <div className="sub-blocked-notice">
                {overview?.active
                  ? "You already have an active subscription. Cancel your current plan above if you wish to switch."
                  : "A subscription checkout is currently pending. Complete or cancel it above before starting a new checkout."}
              </div>
            )}

            <div className="sub-plans-grid">
              {plans.map((planItem) => {
                const isYearly = planItem.plan === "yearly";
                const isCurrentPlan = overview?.subscriptionPlan === planItem.plan && isBlocked;
                const isHighlighted = highlightedPlan === planItem.plan;
                const isSubmittingThis = creatingPlan === planItem.plan;

                return (
                  <div
                    key={planItem.plan}
                    className={`sub-plan-card ${isYearly ? "featured" : ""} ${isHighlighted ? "highlighted" : ""} ${isCurrentPlan ? "current" : ""}`}
                  >
                    <div className="sub-plan-top">
                      <div>
                        <div className="sub-plan-badges">
                          <span className="sub-plan-kicker">{formatPlanName(planItem.plan)}</span>
                          {isYearly && annualSavings > 0 && (
                            <span className="sub-plan-save-badge">Save {formatInrAmount(annualSavings)}/yr</span>
                          )}
                          {isCurrentPlan && (
                            <span className="sub-plan-current-badge">
                              {overview?.active ? "Current Plan" : "Pending"}
                            </span>
                          )}
                        </div>
                        <h3 className="sub-plan-name">{planItem.name}</h3>
                      </div>

                      <div className="sub-plan-price-wrap">
                        <span className="sub-plan-price">{formatInrAmount(planItem.amountInr)}</span>
                        <span className="sub-plan-period">
                          / {planItem.period === "yearly" ? "year" : "month"}
                        </span>
                      </div>
                    </div>

                    <p className="sub-plan-desc">{planItem.description}</p>

                    <ul className="sub-plan-features">
                      <li>Full doctor dashboard, bookings &amp; leave scheduling</li>
                      <li>
                        Billing: {planItem.amount} paise ({planItem.currency}) every {planItem.interval} {planItem.period === "yearly" ? "year" : "month"}
                      </li>
                      <li>
                        Razorpay Plan:{" "}
                        <span className={planItem.razorpayPlanId ? "sub-mono-value" : "sub-muted-inline"}>
                          {planItem.razorpayPlanId || "Auto-resolved on sync/checkout"}
                        </span>
                      </li>
                    </ul>

                    <button
                      type="button"
                      className={isYearly ? "btn-settings-save sub-plan-cta" : "btn-sub-outline-primary sub-plan-cta"}
                      disabled={isBlocked || Boolean(creatingPlan) || isVerifyingPayment || isSyncingPlans}
                      onClick={() => handleSubscribe(planItem.plan)}
                    >
                      {isSubmittingThis
                        ? "Creating Checkout…"
                        : isCurrentPlan
                        ? overview?.active
                          ? "Active Plan"
                          : "Checkout Pending"
                        : `Subscribe ${formatPlanName(planItem.plan)} — ${formatInrAmount(planItem.amountInr)}`}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Optional Checkout Parameters */}
            <div className="sub-checkout-options">
              <div className="settings-group sub-cycle-input-group">
                <label htmlFor="sub-total-count">Billing Cycles (Optional, 1–120)</label>
                <input
                  id="sub-total-count"
                  type="number"
                  min="1"
                  max="120"
                  step="1"
                  placeholder="Default"
                  value={totalCountInput}
                  onChange={(event) => setTotalCountInput(event.target.value)}
                  disabled={isBlocked || Boolean(creatingPlan)}
                />
              </div>

              <label className="sub-notify-check">
                <input
                  type="checkbox"
                  checked={customerNotify}
                  onChange={(event) => setCustomerNotify(event.target.checked)}
                  disabled={isBlocked || Boolean(creatingPlan)}
                />
                <span>Send Razorpay payment notifications via email &amp; SMS</span>
              </label>
            </div>
          </article>

          {/* Subscription History */}
          <article className="doc-panel bookings-panel sub-history-card">
            <div className="doc-panel-header">
              <div>
                <h2 className="doc-panel-title">Subscription History</h2>
                <p className="bookings-result-count">
                  {historyList.length} {historyList.length === 1 ? "record" : "records"}
                </p>
              </div>
            </div>

            <div className="bookings-table-wrap">
              <table className="bookings-table">
                <thead>
                  <tr>
                    <th>Plan</th>
                    <th>Status</th>
                    <th>Subscription ID</th>
                    <th>Amount</th>
                    <th>Expires / End</th>
                    <th>Link</th>
                  </tr>
                </thead>
                <tbody>
                  {historyList.map((entry, index) => (
                    <tr key={entry.id || entry.razorpaySubscriptionId || `sub-${index}`}>
                      <td data-label="Plan"><strong>{formatPlanName(entry.plan)}</strong></td>
                      <td data-label="Status">
                        <span className={`sub-table-status ${entry.status}`}>
                          {entry.status}
                        </span>
                      </td>
                      <td data-label="Subscription ID" className="sub-mono-value">{entry.razorpaySubscriptionId || "—"}</td>
                      <td data-label="Amount">{entry.amountInr ? formatInrAmount(entry.amountInr) : "—"}</td>
                      <td data-label="Expires / End">{formatSubscriptionDate(entry.expiresAt || entry.currentEnd)}</td>
                      <td data-label="Link">
                        {entry.shortUrl ? (
                          <a
                            href={entry.shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="sub-table-link"
                            onClick={() => setOpenedExternalCheckout(true)}
                          >
                            Payment link
                          </a>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                  {historyList.length === 0 && (
                    <tr>
                      <td colSpan="6" className="bookings-empty-state">
                        No subscription history found for this clinic account yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}
