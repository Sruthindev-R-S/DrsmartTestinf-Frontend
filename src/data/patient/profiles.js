export const profilesStorageKey = "drsmart-user-profiles";
export const bookingsStorageKey = "drsmart-user-bookings";
export const userProfileStorageKey = "drsmart-authenticated-user";

export function getStoredUserProfile() {
  try {
    const data = window.localStorage.getItem(userProfileStorageKey);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function saveUserProfile(user) {
  window.localStorage.setItem(userProfileStorageKey, JSON.stringify(user));
  return user;
}

export function clearUserProfile() {
  window.localStorage.removeItem(userProfileStorageKey);
}
