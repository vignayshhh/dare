"use client";

import { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  Check,
  X,
  Camera,
  LoaderCircle,
} from "lucide-react";
import { useAuthStore } from "../../stores/useAuthStore-v2";
import { Avatar } from "../ui/Avatar";
import { useAvatarStore } from "../../stores/avatarStore";
import { usePostsStore } from "../../stores/usePostsStore";
import { avatarSyncService } from "@/services/avatarSyncService";
import { useProfileDataStore } from "../../stores/profileDataStore";
import { profileSyncService } from "@/services/profileSyncService";

import styles from "./ProfileEditScreen.module.css";

interface ProfileEditScreenProps {
  onBack: () => void;
}

export function ProfileEditScreen({ onBack }: ProfileEditScreenProps) {
  const { user, updateProfile, uploadAvatar } = useAuthStore();
  const {
    setGlobalAvatar,
    setCurrentUserId,
    setCurrentUsername,
    clearAvatarStore,
    setUserAvatar,
  } = useAvatarStore();
  const postsStore = usePostsStore();
  const { setCurrentUserProfile } = useProfileDataStore();
  const [isLoading, setIsLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">(
    "idle",
  );

  // Debug function to clear cache (automatic only)
  const handleClearCache = () => {
    console.log("🗑️ AUTO CLEARING CACHE (Avatar Updated)");
    clearAvatarStore();
    if ("clearCachedData" in postsStore) {
      (postsStore as any).clearCachedData();
    }
  };
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [username, setUsername] = useState(user?.username || "");
  const [bio, setBio] = useState(user?.bio || "");

  // Debug user state - Handle user switching and persistence
  useEffect(() => {
    console.log("👤 ProfileEditScreen - User state updated:", {
      userId: user?.id,
      displayName: user?.displayName,
      username: user?.username,
      avatar: user?.avatar ? "has avatar" : "no avatar",
      avatarUrl: user?.avatar,
    });

    // Clear store if user switched (different user logged in)
    const { currentUserId, currentUsername } = useAvatarStore.getState();
    if (currentUserId && user?.id && currentUserId !== user.id) {
      console.log("🔄 USER SWITCHED - Clearing avatar store and cached posts");
      clearAvatarStore();
      // 🗑️ AUTO: Clear cached posts to force refresh with new user's data
      if ("clearCachedData" in postsStore) {
        (postsStore as any).clearCachedData();
      }
    }

    // Set current user info in store
    if (user?.id) {
      setCurrentUserId(user.id);
      console.log("🔥 CURRENT USER ID SET");

      if (user?.username) {
        setCurrentUsername(user.username);
        console.log("🔥 CURRENT USERNAME SET");
      }

      // Priority: Supabase avatar > stored avatar > nothing
      if (user?.avatar) {
        setGlobalAvatar(user.avatar);
        setUserAvatar(user.id, user.avatar);
        console.log("🔥 GLOBAL AVATAR SET FROM SUPABASE");
        console.log("💾 AVATAR STORED FOR USER FROM SUPABASE");
      } else {
        // User has no avatar in Supabase, check if we have one stored
        const { getStoredAvatar } = useAvatarStore.getState();
        const storedAvatar = getStoredAvatar(user.id);
        if (storedAvatar) {
          setGlobalAvatar(storedAvatar);
          console.log("🔥 RESTORED AVATAR FROM LOCAL STORAGE");

          // 🔥 SUPABASE SYNC: Sync stored avatar to Supabase so friends can see it
          setTimeout(async () => {
            console.log("🔥 SYNCING STORED AVATAR TO SUPABASE");
            // Avatar sync handled by avatarSyncService
          }, 500);
        } else {
          console.log("🔥 NO AVATAR FOUND IN SUPABASE OR STORAGE");
        }
      }
    }
  }, [
    user,
    setGlobalAvatar,
    setCurrentUserId,
    setCurrentUsername,
    clearAvatarStore,
  ]);

  // Validation state
  const [displayNameError, setDisplayNameError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [avatarError, setAvatarError] = useState("");

  // Validate display name
  const validateDisplayName = (name: string): string => {
    if (!name.trim()) return "Display name is required";
    if (name.trim().length < 2)
      return "Display name must be at least 2 characters";
    if (name.trim().length > 50)
      return "Display name must be 50 characters or less";
    return "";
  };

  // Validate username
  const validateUsername = (name: string): string => {
    if (!name.trim()) return "Username is required";
    if (name.trim().length < 3) return "Username must be at least 3 characters";
    if (name.trim().length > 20)
      return "Username must be 20 characters or less";
    if (!/^[a-zA-Z0-9_]+$/.test(name)) {
      return "Username can only contain letters, numbers, and underscores";
    }
    return "";
  };

  // Handle avatar upload
  const handleAvatarUpload = async (file: File) => {
    setAvatarError("");
    setIsUploadingAvatar(true);
    try {
      console.log("🖼️ Starting avatar upload for file:", file.name, file.type);
      const response = await uploadAvatar(file);
      console.log("🖼️ Avatar upload response:", response);

      if (response.success && response.user?.avatar) {
        console.log("✅ Avatar uploaded successfully");
        console.log("🖼️ New avatar URL:", response.user.avatar);

        // 🔥 AGGRESSIVE: Set global avatar immediately
        setGlobalAvatar(response.user.avatar);
        console.log("🔥 GLOBAL AVATAR SET IN STORE");

        // 💾 PERSISTENCE: Store avatar for this user specifically
        if (user?.id) {
          setUserAvatar(user.id, response.user.avatar);
          console.log("💾 AVATAR STORED FOR USER:", user.id);
        }

        // 🗑️ AUTO: Clear posts cache to refresh with new avatar
        console.log("🗑️ AUTO CLEARING POSTS CACHE (Avatar Updated)");
        if ("clearCachedData" in postsStore) {
          (postsStore as any).clearCachedData();
        }

        // 🔥 SUPABASE SYNC: Ensure avatar is synced to Supabase so friends can see it
        console.log("🔥 SYNCING AVATAR TO SUPABASE FOR FRIENDS");
        setTimeout(async () => {
          // 🚀 NEW: Force refresh avatar in sync service to trigger real-time updates
          console.log("🚀 TRIGGERING REAL-TIME AVATAR SYNC SERVICE");
          if (user?.id) {
            await avatarSyncService.refreshUserAvatar(user.id);
          }
        }, 1000); // Delay to ensure local storage is updated first
      } else {
        console.error("❌ Avatar upload failed:", response.error);
        setAvatarError("Could not upload your photo. Please try again.");
      }
    } catch (error) {
      console.error("❌ Avatar upload error:", error);
      setAvatarError("Could not upload your photo. Please try again.");
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    console.log("📁 FILE INPUT CHANGED!");
    console.log("📁 Event target files:", event.target.files);

    const file = event.target.files?.[0];
    if (file) {
      console.log("📄 FILE SELECTED:");
      console.log("  - Name:", file.name);
      console.log("  - Type:", file.type);
      console.log("  - Size:", file.size);
      console.log("  - Last modified:", file.lastModified);

      console.log("🚀 STARTING AVATAR UPLOAD...");
      handleAvatarUpload(file);
    } else {
      console.log("❌ NO FILE SELECTED");
    }
  };

  // Trigger file input click
  const handleAvatarClick = () => {
    console.log("🖼️ Avatar clicked!");
    console.log("fileInputRef.current:", fileInputRef.current);
    fileInputRef.current?.click();
  };

  // Real-time validation
  useEffect(() => {
    setDisplayNameError(validateDisplayName(displayName));
  }, [displayName]);

  useEffect(() => {
    setUsernameError(validateUsername(username));
  }, [username]);

  const handleSave = async () => {
    // Validate all fields
    const dnError = validateDisplayName(displayName);
    const unError = validateUsername(username);

    if (dnError || unError) {
      setDisplayNameError(dnError);
      setUsernameError(unError);
      return;
    }

    setIsLoading(true);
    setSaveStatus("idle");

    try {
      const updates: { displayName?: string; username?: string; bio?: string } =
        {
          displayName: displayName.trim(),
          // Keep an intentional empty value so a user can clear an existing bio.
          bio: bio.trim(),
        };

      // Include username if it changed
      if (username.trim() && username.trim() !== user?.username) {
        updates.username = username.trim().toLowerCase();
      }

      const response = await updateProfile(updates);

      if (response.success) {
        setSaveStatus("success");

        // 🔥 Update profile data store so changes propagate everywhere
        if (user?.id) {
          const finalDisplayName = displayName.trim();
          const finalUsername = updates.username || user.username;
          setCurrentUserProfile(user.id, finalDisplayName, finalUsername);
          console.log("🔥 PROFILE DATA STORE UPDATED:", {
            finalDisplayName,
            finalUsername,
          });

          // 🗑️ Clear posts cache so feed refreshes with new name
          console.log("🗑️ AUTO CLEARING POSTS CACHE (Profile Updated)");
          if ("clearCachedData" in postsStore) {
            (postsStore as any).clearCachedData();
          }

          // 🚀 Trigger real-time profile sync so friends see the change
          console.log("🚀 TRIGGERING REAL-TIME PROFILE SYNC");
          await profileSyncService.refreshUserProfile(user.id);
        }

        // Wait a moment to show success feedback
        setTimeout(() => {
          onBack();
        }, 1000);
      } else {
        setSaveStatus("error");
        setTimeout(() => setSaveStatus("idle"), 3000);
      }
    } catch (error) {
      console.error("Failed to update profile:", error);
      setSaveStatus("error");
      setTimeout(() => setSaveStatus("idle"), 3000);
    } finally {
      setIsLoading(false);
    }
  };

  const isFormValid =
    !displayNameError &&
    !usernameError &&
    displayName.trim() &&
    username.trim();

  const isBusy = isLoading || isUploadingAvatar || saveStatus === "success";

  return (
    <div className={`app-viewport ${styles.screen}`}>
      <div className={styles.container}>
        <header className={styles.header}>
          <button type="button" onClick={onBack} className={styles.back} aria-label="Back" disabled={isBusy}><ArrowLeft size={21} /></button>
          <span className={styles.headerLabel}>YOUR PROFILE</span>
          <button type="submit" form="edit-profile-form" disabled={!isFormValid || isBusy} className={styles.save} aria-busy={isLoading}>
            {isLoading ? <><LoaderCircle size={16} className={styles.spinner} /> Saving...</> : saveStatus === "success" ? <><Check size={16} /> Saved</> : "Save"}
          </button>
        </header>
        <main className={styles.content}>
          <div className={styles.heading}><h1>Edit Profile</h1><p>A little more you.</p></div>
          <section className={styles.identity} aria-label="Profile photo">
            <button type="button" className={styles.portrait} onClick={handleAvatarClick} disabled={isBusy} aria-label="Change profile photo" aria-busy={isUploadingAvatar}>
              <Avatar src={user?.avatar || ""} alt={displayName || "Your profile photo"} size={104} clickable={false} userId={user?.id} className={styles.avatar} />
              <span className={styles.camera}>{isUploadingAvatar ? <LoaderCircle size={17} className={styles.spinner} /> : <Camera size={17} />}</span>
            </button>
            <div className={styles.identityCopy}>
              <p className={styles.previewName}>{displayName.trim() || "Your name"}</p>
              <p className={styles.handle}>@{username || "username"}</p>
              <button type="button" onClick={handleAvatarClick} disabled={isBusy} className={styles.changePhoto}>{isUploadingAvatar ? "Uploading photo..." : "Change photo"}</button>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} hidden aria-label="Upload profile photo" disabled={isBusy} />
          </section>
          <p className={styles.photoHint}>Photo changes are saved immediately.</p>
          {avatarError && <p className={styles.error} role="alert">{avatarError}</p>}
          <form id="edit-profile-form" className={styles.form} onSubmit={(event) => { event.preventDefault(); if (!isBusy && isFormValid) void handleSave(); }}>
            <fieldset className={styles.fields} disabled={isBusy}>
              <legend className={styles.sectionLabel}>THE BASICS</legend>
              <div className={styles.field}>
                <label htmlFor="profile-display-name">Display name</label>
                <input id="profile-display-name" type="text" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Enter your display name" maxLength={50} autoComplete="name" aria-invalid={Boolean(displayNameError)} aria-describedby="profile-name-hint" />
                <p id="profile-name-hint" className={displayNameError ? styles.error : styles.hint}>{displayNameError || "The name friends see on your profile and posts."}</p>
              </div>
              <div className={styles.field}>
                <label htmlFor="profile-username">Username</label>
                <div className={styles.usernameInput}><span aria-hidden="true">@</span>
                  <input id="profile-username" type="text" value={username} onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/[^a-zA-Z0-9_]/g, ""))} placeholder="username" maxLength={20} autoComplete="username" autoCapitalize="none" spellCheck={false} aria-invalid={Boolean(usernameError)} aria-describedby="profile-username-hint" />
                </div>
                <p id="profile-username-hint" className={usernameError ? styles.error : styles.hint}>{usernameError || "Your unique handle. Letters, numbers and underscores."}</p>
              </div>
              <div className={styles.field}>
                <div className={styles.labelRow}><label htmlFor="profile-bio">Bio</label><span>Optional</span></div>
                <textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Tell friends a little about yourself" maxLength={500} rows={4} aria-describedby="profile-bio-hint" />
                <div className={styles.bioFooter}><p id="profile-bio-hint" className={styles.hint}>A few words that feel like you.</p><span className={styles.counter}>{bio.length}/500</span></div>
              </div>
            </fieldset>
            {saveStatus === "success" && <div className={styles.feedback} role="status"><Check size={18} /><span>Profile Updated!</span></div>}
            {saveStatus === "error" && <div className={`${styles.feedback} ${styles.error}`} role="alert"><X size={18} /><span>Could not save your changes. Please try again.</span></div>}
          </form>
        </main>
      </div>
    </div>
  );
}
