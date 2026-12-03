import { useEffect, useState } from "react";
import UserSidebar from "../Components/UserSidebar";
import { profilesStorageKey, userProfileStorageKey } from "../data/profiles";
import { findProfilesByOwnerEmail, addPatientProfile } from "../../api";
import "./UserPortal.css";

function getProfileKey(profile) {
  return profile.profile_id || profile.profileId || profile.id || `${profile.profile_name || profile.name}-${profile.profile_phone || profile.phone_number || profile.phone}`;
}

function mergeProfiles(existingProfiles, returnedProfiles) {
  const mergedProfiles = [...existingProfiles];
  returnedProfiles.forEach((profile) => {
    const profileKey = getProfileKey(profile);
    const existingIndex = mergedProfiles.findIndex((item) => getProfileKey(item) === profileKey);
    if (existingIndex >= 0) {
      mergedProfiles[existingIndex] = { ...mergedProfiles[existingIndex], ...profile };
    } else {
      mergedProfiles.push(profile);
    }
  });
  return mergedProfiles;
}

export default function UserProfile() {
  const [authenticatedUser] = useState(() => {
    try {
      return JSON.parse(window.localStorage.getItem(userProfileStorageKey) || "null");
    } catch {
      return null;
    }
  });

  const [profiles, setProfiles] = useState(() => {
    let baseProfiles = [];
    const savedProfiles = window.localStorage.getItem(profilesStorageKey);
    if (savedProfiles) {
      try {
        const parsed = JSON.parse(savedProfiles);
        if (Array.isArray(parsed) && parsed.length > 0) {
          baseProfiles = parsed.filter((p) => p && p.id && p.name);
        }
      } catch {
      }
    }

    let auth = null;
    try {
      auth = JSON.parse(window.localStorage.getItem(userProfileStorageKey) || "null");
    } catch {
      auth = null;
    }

    if (auth?.id && auth?.name) {
      const authProfile = {
        id: auth.id,
        name: auth.name,
        age: auth.age,
        email: auth.email,
        phone_number: auth.phone_number || auth.phone,
      };
      return mergeProfiles(baseProfiles, [authProfile]);
    }

    return baseProfiles;
  });

  const [profileForm, setProfileForm] = useState({
    name: "",
    age: "",
    email: authenticatedUser?.email || "",
    phone: "",
  });
  const [status, setStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const userEmail = authenticatedUser?.email;
    if (userEmail) {
      findProfilesByOwnerEmail(userEmail)
        .then((responseBody) => {
          const returnedProfiles = responseBody.profiles || responseBody.profile || responseBody.user || responseBody.data || responseBody;
          const profileList = Array.isArray(returnedProfiles) ? returnedProfiles : [returnedProfiles];
          const validProfiles = profileList
            .filter((p) => p && (p.id || p.profile_name || p.name))
            .map((p) => ({
              id: getProfileKey(p),
              name: p.profile_name || p.name,
              age: p.profile_age || p.age,
              email: userEmail,
              phone_number: p.profile_phone || p.phone_number || p.phone,
            }));
          if (validProfiles.length > 0) {
            setProfiles((current) => {
              const updated = mergeProfiles(current, validProfiles);
              window.localStorage.setItem(profilesStorageKey, JSON.stringify(updated));
              return updated;
            });
          }
        })
        .catch(() => {});
    }
  }, [authenticatedUser?.email]);

  function handleProfileChange(event) {
    setProfileForm({ ...profileForm, [event.target.name]: event.target.value });
  }

  function isAccountProfile(profile) {
    return (
      String(profile.id) === String(authenticatedUser?.id) ||
      (profile.phone_number && profile.phone_number === authenticatedUser?.phone_number)
    );
  }

  async function addProfile(event) {
    event.preventDefault();
    setStatus("");
    const accountEmail = authenticatedUser?.email?.trim() || profileForm.email.trim();

    if (!profileForm.name.trim()) {
      setStatus("Please enter the profile person's name.");
      return;
    }
    if (!profileForm.phone.trim()) {
      setStatus("Enter the profile person's mobile number.");
      return;
    }

    setIsSubmitting(true);
    setStatus("Saving family profile...");

    try {
      let savedProfile = null;
      try {
        const responseBody = await addPatientProfile({
          owner_email: accountEmail,
          profile_name: profileForm.name.trim(),
          profile_age: Number(profileForm.age) || 0,
          profile_phone: profileForm.phone.trim(),
        });
        savedProfile = responseBody.profile || responseBody.user || responseBody;
      } catch {
      }

      const newProfile = {
        id: savedProfile?.profile_id || savedProfile?.id || `profile-${Date.now()}`,
        name: savedProfile?.profile_name || profileForm.name.trim(),
        age: savedProfile?.profile_age || Number(profileForm.age) || 0,
        email: accountEmail,
        phone_number: savedProfile?.profile_phone || profileForm.phone.trim(),
      };

      const updatedProfiles = [...profiles, newProfile];
      setProfiles(updatedProfiles);
      window.localStorage.setItem(profilesStorageKey, JSON.stringify(updatedProfiles));
      setProfileForm({ name: "", age: "", email: accountEmail, phone: "" });
      setStatus("Profile added successfully!");
    } catch (error) {
      setStatus(error.message || "Unable to save profile.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function deleteProfile(profile) {
    if (isAccountProfile(profile)) {
      setStatus("The primary account profile cannot be deleted.");
      return;
    }

    const remainingProfiles = profiles.filter((item) => item.id !== profile.id);
    setProfiles(remainingProfiles);
    window.localStorage.setItem(profilesStorageKey, JSON.stringify(remainingProfiles));
    setStatus("Profile deleted successfully.");
  }

  return (
    <div className="user-portal-page">
      <UserSidebar />

      <main className="user-portal-main">
        <section className="user-portal-hero">
          <div className="user-portal-container">
            <div className="user-portal-header">
              <div className="user-portal-badge">Noble Edge &bull; Family Registry</div>
              <h1 className="user-portal-title">
                Patient &amp; <span className="user-portal-highlight">Family Profiles</span>
              </h1>
              <p className="user-portal-subtitle">
                Manage your primary medical profile and family members for quick one-click doctor consultations and live token tracking.
              </p>
            </div>

            {status && (
              <div
                className={`portal-status-alert ${status.toLowerCase().includes("fail") || status.toLowerCase().includes("error") ? "error" : "info"}`}
                role="status"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                <span>{status}</span>
              </div>
            )}

            <div className="portal-section-header">
              <h2 className="portal-section-title">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Registered Profiles ({profiles.length})</span>
              </h2>
            </div>

            <div className="profiles-grid">
              {profiles.map((profile) => {
                const isPrimary = isAccountProfile(profile);
                const initialLetter = profile.name ? profile.name.trim()[0].toUpperCase() : "P";

                return (
                  <article className="modern-profile-card" key={profile.id}>
                    <div className="profile-card-top">
                      <div className="profile-avatar-circle" aria-hidden="true">
                        {initialLetter}
                      </div>
                      <span className={`profile-type-badge ${isPrimary ? "primary" : "dependent"}`}>
                        {isPrimary ? "Primary Account" : "Family Member"}
                      </span>
                    </div>

                    <h3 className="profile-name">{profile.name}</h3>

                    <div className="profile-detail-rows">
                      <div className="detail-row">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                          <line x1="16" y1="2" x2="16" y2="6" />
                          <line x1="8" y1="2" x2="8" y2="6" />
                          <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <span><strong>Age:</strong> {profile.age || "Not specified"}</span>
                      </div>

                      {(profile.phone_number || profile.phone) && (
                        <div className="detail-row">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                          </svg>
                          <span><strong>Mobile:</strong> {profile.phone_number || profile.phone}</span>
                        </div>
                      )}

                      {profile.email && (
                        <div className="detail-row">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                            <polyline points="22,6 12,13 2,6" />
                          </svg>
                          <span><strong>Email:</strong> {profile.email}</span>
                        </div>
                      )}
                    </div>

                    {!isPrimary && (
                      <button
                        className="btn-delete-profile"
                        type="button"
                        onClick={() => deleteProfile(profile)}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                        </svg>
                        <span>Delete Profile</span>
                      </button>
                    )}
                  </article>
                );
              })}
            </div>

            <div className="add-profile-card">
              <div className="add-profile-header">
                <h3>Add a Family Member</h3>
                <p>Register a family member (child, spouse, elder) for instant doctor appointment booking.</p>
              </div>

              <form onSubmit={addProfile}>
                <div className="profile-inputs-row">
                  <div className="portal-field-group">
                    <label htmlFor="family-member-name">Full Name *</label>
                    <input
                      id="family-member-name"
                      name="name"
                      type="text"
                      placeholder="e.g. Maya Thomas"
                      value={profileForm.name}
                      onChange={handleProfileChange}
                      required
                    />
                  </div>

                  <div className="portal-field-group">
                    <label htmlFor="family-member-age">Age *</label>
                    <input
                      id="family-member-age"
                      name="age"
                      type="number"
                      min="0"
                      max="125"
                      placeholder="e.g. 26"
                      value={profileForm.age}
                      onChange={handleProfileChange}
                      required
                    />
                  </div>

                  <div className="portal-field-group">
                    <label htmlFor="family-member-phone">Mobile Number *</label>
                    <input
                      id="family-member-phone"
                      name="phone"
                      type="tel"
                      placeholder="e.g. +91 9876543210"
                      value={profileForm.phone}
                      onChange={handleProfileChange}
                      required
                    />
                  </div>
                </div>

                <button
                  className="btn-add-profile-submit"
                  type="submit"
                  disabled={isSubmitting}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  <span>{isSubmitting ? "Adding Profile..." : "Add Family Profile"}</span>
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}