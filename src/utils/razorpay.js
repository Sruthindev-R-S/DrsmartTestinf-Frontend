const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

let loadingPromise = null;

/**
 * Dynamically loads Razorpay Checkout JS once and resolves window.Razorpay.
 */
export function loadRazorpayScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay Checkout is only available in a browser."));
  }

  if (window.Razorpay) {
    return Promise.resolve(window.Razorpay);
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${RAZORPAY_SCRIPT_URL}"]`);
    if (existingScript) {
      if (existingScript.dataset.loaded === "true" && window.Razorpay) {
        resolve(window.Razorpay);
        return;
      }

      const handleLoad = () => {
        existingScript.dataset.loaded = "true";
        if (window.Razorpay) {
          resolve(window.Razorpay);
        } else {
          loadingPromise = null;
          reject(new Error("Razorpay SDK loaded without initializing window.Razorpay."));
        }
      };

      const handleError = () => {
        loadingPromise = null;
        existingScript.remove();
        reject(new Error("Unable to load Razorpay Checkout script."));
      };

      existingScript.addEventListener("load", handleLoad, { once: true });
      existingScript.addEventListener("error", handleError, { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      if (window.Razorpay) {
        resolve(window.Razorpay);
      } else {
        loadingPromise = null;
        reject(new Error("Razorpay Checkout failed to initialize."));
      }
    };
    script.onerror = () => {
      loadingPromise = null;
      script.remove();
      reject(new Error("Unable to load Razorpay Checkout script. Use the hosted payment link instead."));
    };

    document.body.appendChild(script);
  });

  return loadingPromise;
}

/**
 * Opens Razorpay Standard Checkout for a created doctor subscription.
 */
export async function openRazorpaySubscriptionCheckout({
  checkout,
  doctor,
  planLabel,
  onSuccess,
  onFailure,
  onDismiss,
}) {
  const keyId = checkout?.key_id;
  const subscriptionId = checkout?.subscription_id || checkout?.razorpay_subscription_id;

  if (!keyId || !subscriptionId) {
    throw new Error("Checkout response is missing Razorpay key_id or subscription_id.");
  }

  const RazorpayConstructor = await loadRazorpayScript();

  const prefill = {};
  if (doctor?.name) prefill.name = doctor.name;
  if (doctor?.email) prefill.email = doctor.email;
  if (doctor?.phoneNumber) prefill.contact = doctor.phoneNumber;

  const instance = new RazorpayConstructor({
    key: keyId,
    subscription_id: subscriptionId,
    name: "Dr Smart",
    description: planLabel || "Doctor Clinic Subscription",
    prefill,
    theme: {
      color: "#2e7d61",
    },
    handler: (response) => {
      onSuccess?.(response);
    },
    modal: {
      ondismiss: () => {
        onDismiss?.();
      },
    },
  });

  if (typeof instance.on === "function") {
    instance.on("payment.failed", (failureEvent) => {
      onFailure?.(failureEvent);
    });
  }

  instance.open();
  return instance;
}
