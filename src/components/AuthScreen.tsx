import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  OAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from "firebase/auth";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  User as UserIcon,
} from "lucide-react";
import { auth, googleProvider } from "../firebase";
import { useTheme } from "../hooks/useTheme";
import { useLanguage } from "../hooks/useLanguage";
import { EtudeLabMark } from "./EtudeLabMark";
import { ThemeToggle } from "./ThemeToggle";
import liquidHeroImg from "../assets/images/auth_liquid_glass_hero.jpg";
import liquidHeroDarkImg from "../assets/images/auth_liquid_glass_dark_4k_1798652388466.jpg";

type AuthMode = "login" | "register";

interface AuthScreenProps {
  onRegisterGuardChange?: (blocked: boolean) => void;
  onDemoLogin?: (email: string) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/operation-not-allowed":
      return "Ce mode de connexion n'est pas encore activé dans Firebase Authentication.";
    case "auth/email-already-in-use":
      return "Un compte existe déjà avec cette adresse e-mail.";
    case "auth/invalid-email":
      return "Adresse e-mail invalide.";
    case "auth/weak-password":
      return "Le mot de passe doit contenir au moins 6 caractères.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "E-mail ou mot de passe incorrect.";
    case "auth/too-many-requests":
      return "Trop de tentatives. Patiente un instant.";
    case "auth/popup-closed-by-user":
      return "Fenêtre fermée avant la fin.";
    default:
      return err instanceof Error ? err.message : "Erreur d'authentification.";
  }
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-[#1B231E] dark:fill-[#E7EFE9] shrink-0" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

export function AuthScreen({ onRegisterGuardChange, onDemoLogin }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

  const { isDark } = useTheme();
  const { lang, setLang, t } = useLanguage();
  const prevDarkRef = useRef(isDark);
  const [igniteKey, setIgniteKey] = useState(0);

  useEffect(() => {
    if (isDark && !prevDarkRef.current) {
      setIgniteKey((k) => k + 1);
    }
    prevDarkRef.current = isDark;
  }, [isDark]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    if (next === "register") {
      setNotice(null);
    }
  };

  const applyPersistence = async () => {
    await setPersistence(
      auth,
      rememberMe ? browserLocalPersistence : browserSessionPersistence
    ).catch(() => undefined);
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await applyPersistence();
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleAppleLogin = async () => {
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      await applyPersistence();
      const appleProvider = new OAuthProvider("apple.com");
      await signInWithPopup(auth, appleProvider);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (onDemoLogin) {
      setError(null);
      setNotice(null);
      onDemoLogin(email.trim());
      return;
    }
    if (!email.trim() || !password) {
      setError(t("Saisis ton e-mail et ton mot de passe.", "Enter your email and password."));
      return;
    }
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      onRegisterGuardChange?.(false);
      await applyPersistence();
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError(t("Complète ton adresse e-mail et ton mot de passe.", "Fill in your email and password."));
      return;
    }
    if (password.length < 6) {
      setError(t("Le mot de passe doit contenir au moins 6 caractères.", "Password must be at least 6 characters."));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("Les deux mots de passe ne correspondent pas.", "Passwords do not match."));
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);
    onRegisterGuardChange?.(true);

    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (fullName.trim()) {
        await updateProfile(cred.user, { displayName: fullName.trim() }).catch(() => undefined);
      }
      await sendEmailVerification(cred.user).catch(() => undefined);
      await signOut(auth);

      const savedEmail = email.trim();
      setFullName("");
      setPassword("");
      setConfirmPassword("");
      setEmail(savedEmail);
      setMode("login");
      setNotice(t("Compte créé. Connecte-toi avec tes identifiants.", "Account created. Sign in with your credentials."));
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setTimeout(() => {
        onRegisterGuardChange?.(false);
      }, 250);
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError(t("Indique d'abord ton adresse e-mail.", "Enter your email address first."));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice(
        t(
          "E-mail de réinitialisation envoyé à " + email.trim() + ".",
          "Password reset email sent to " + email.trim() + "."
        )
      );
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#D4DAD2] font-sans text-[#1B231E] select-none">
      {/* Crisp 3D botanical-scientific background (light edition) */}
      <img
        src={liquidHeroImg}
        alt=""
        decoding="sync"
        referrerPolicy="no-referrer"
        className={`absolute inset-0 w-full h-full object-cover object-[22%_center] lg:object-center pointer-events-none transition-opacity duration-500 ${
          isDark ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* Dedicated multi-colored luminous dark-mode companion background with flash ignition */}
      {isDark && (
        <div key={igniteKey} className="pointer-events-none absolute inset-0">
          <img
            src={liquidHeroDarkImg}
            alt=""
            decoding="sync"
            referrerPolicy="no-referrer"
            className="animate-dark-ignite absolute inset-0 w-full h-full object-cover object-[22%_center] lg:object-center"
          />

          {/* Brief luminous power-on flash burst centered over the sculpture */}
          <div
            aria-hidden="true"
            className="hidden lg:block animate-auth-flash absolute inset-0 mix-blend-screen"
            style={{
              background:
                "radial-gradient(ellipse 30% 42% at 28% 45%, rgba(255, 250, 232, 0.36) 0%, rgba(110, 205, 255, 0.16) 42%, rgba(72, 200, 128, 0.12) 64%, rgba(0, 0, 0, 0) 82%)",
            }}
          />

          {/* Delicate localized ambient glows: yellow flowers, blue DNA, green pines/bonsai/moss orbs/leaves, white crystals */}
          <div
            aria-hidden="true"
            className="hidden lg:block animate-auth-glow absolute inset-0 mix-blend-screen"
            style={{
              background: [
                "radial-gradient(circle 10vw at 22.5% 24%, rgba(255, 224, 118, 0.24) 0%, rgba(255, 210, 90, 0) 70%)",
                "radial-gradient(ellipse 6.5vw 16vw at 36.2% 35%, rgba(100, 195, 255, 0.28) 0%, rgba(80, 175, 255, 0) 72%)",
                "radial-gradient(ellipse 7vw 10vw at 14% 40%, rgba(68, 222, 122, 0.26) 0%, rgba(46, 180, 96, 0) 72%)",
                "radial-gradient(ellipse 8vw 9vw at 43% 31%, rgba(68, 218, 124, 0.24) 0%, rgba(46, 180, 96, 0) 72%)",
                "radial-gradient(circle 4.5vw at 17.5% 75%, rgba(72, 224, 128, 0.26) 0%, rgba(46, 180, 96, 0) 72%)",
                "radial-gradient(ellipse 10vw 7vw at 29% 82%, rgba(76, 232, 134, 0.24) 0%, rgba(46, 180, 96, 0) 72%)",
                "radial-gradient(ellipse 18vw 8vw at 29% 63%, rgba(242, 250, 255, 0.22) 0%, rgba(235, 245, 255, 0) 72%)",
              ].join(", "),
            }}
          />
        </div>
      )}

      {/* Refined subtle precision drafting grid over the calm right canvas */}
      <div
        aria-hidden="true"
        className="liquid-glass-grid pointer-events-none absolute inset-0"
      />

      {/* Soft translucent veil only on mobile for legibility — keep desktop fully clear */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#D4DAD2]/45 lg:bg-transparent dark:bg-[#0A130E]/25 dark:lg:bg-transparent transition-colors"
      />

      {/* Top-right floating language & theme switch */}
      <div className="fixed top-5 right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setLang(lang === "fr" ? "en" : "fr")}
          className="liquid-glass-btn h-[34px] px-3 rounded-full text-[11px] font-semibold tracking-wide text-[#2A372F] dark:text-[#E2EDE6] cursor-pointer"
          aria-label={t("Passer en anglais", "Switch to French")}
          title={t("Passer en anglais", "Switch to French")}
        >
          {lang === "fr" ? "FR" : "EN"}
        </button>
        <ThemeToggle variant="pill" />
      </div>

      {/* Integrated circular-soft Liquid Glass login vessel */}
      <div className="absolute inset-0 z-10 flex items-center justify-center lg:justify-end px-5 sm:px-10 lg:pr-[6vw] xl:pr-[7.5vw]">
        <div className="relative animate-portal-bloom">
          {/* Outer faint concentric glass ring echoing orbital geometry (cool silver/white, zero gold) */}
          <div
            aria-hidden="true"
            className="hidden sm:block pointer-events-none absolute -inset-3.5 rounded-[58px] border border-white/40"
          />

          <div className="liquid-glass-orb relative w-full max-w-[392px] min-w-[310px] sm:w-[392px] rounded-[46px] px-8 py-8 sm:px-9 sm:py-9 overflow-hidden">
            {/* Minimal circular brand mark */}
            <div className="relative flex flex-col items-center text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-white/55 border border-white/80 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),0_8px_20px_rgba(14,38,26,0.1)] flex items-center justify-center mb-3">
                <EtudeLabMark className="w-8 h-7" />
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight text-[#16201A]">
                {mode === "login" ? "ÉtudeLab" : t("Créer un compte", "Create an account")}
              </h1>
            </div>

            {notice && (
              <div className="relative mb-4 flex items-center gap-2 rounded-full bg-[#145937]/12 border border-[#145937]/25 px-4 py-2 text-xs text-[#0F4329]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#145937]" />
                <span>{notice}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="animate-error-glow relative mb-4 flex items-center justify-center gap-2 rounded-full bg-[#DC2626]/12 dark:bg-[#EF4444]/16 border border-[#DC2626]/35 dark:border-[#F87171]/35 px-4 py-2 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] text-center"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.9)] shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form
              noValidate
              onSubmit={mode === "login" ? handleLogin : handleRegister}
              className="relative space-y-3"
            >
              {mode === "register" && (
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#435147] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={t("Nom complet", "Full name")}
                    className="liquid-glass-field w-full rounded-full pl-11 pr-4 py-3 text-sm text-[#16201A] placeholder:text-[#5C6960] focus:outline-none focus:bg-white/75 focus:border-[#145937]/55 focus:shadow-[0_0_0_3px_rgba(20,89,55,0.14)] transition"
                  />
                </div>
              )}

              <div className="relative">
                <Mail className="w-4 h-4 text-[#435147] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-email"
                  type={mode === "login" && onDemoLogin ? "text" : "email"}
                  required={!(mode === "login" && onDemoLogin)}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("Adresse e-mail", "Email address")}
                  autoComplete="email"
                  className="liquid-glass-field w-full rounded-full pl-11 pr-4 py-3 text-sm text-[#16201A] placeholder:text-[#5C6960] focus:outline-none focus:bg-white/75 focus:border-[#145937]/55 focus:shadow-[0_0_0_3px_rgba(20,89,55,0.14)] transition"
                />
              </div>

              <div className="relative">
                <Lock className="w-4 h-4 text-[#435147] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required={!(mode === "login" && onDemoLogin)}
                  minLength={mode === "login" && onDemoLogin ? undefined : 6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("Mot de passe", "Password")}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="liquid-glass-field w-full rounded-full pl-11 pr-11 py-3 text-sm text-[#16201A] placeholder:text-[#5C6960] focus:outline-none focus:bg-white/75 focus:border-[#145937]/55 focus:shadow-[0_0_0_3px_rgba(20,89,55,0.14)] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#4C5A50] hover:text-[#145937] cursor-pointer transition-colors"
                  aria-label={
                    showPassword
                      ? t("Masquer le mot de passe", "Hide password")
                      : t("Afficher le mot de passe", "Show password")
                  }
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {mode === "register" && (
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#435147] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t("Confirmer le mot de passe", "Confirm password")}
                    autoComplete="new-password"
                    className="liquid-glass-field w-full rounded-full pl-11 pr-4 py-3 text-sm text-[#16201A] placeholder:text-[#5C6960] focus:outline-none focus:bg-white/75 focus:border-[#145937]/55 focus:shadow-[0_0_0_3px_rgba(20,89,55,0.14)] transition"
                  />
                </div>
              )}

              {mode === "login" && (
                <div className="flex items-center justify-between px-2 pt-0.5 text-xs text-[#3C4940]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-3.5 h-3.5 rounded accent-[#145937] cursor-pointer"
                    />
                    <span>{t("Se souvenir", "Remember me")}</span>
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="hover:text-[#0D3F27] underline underline-offset-2 cursor-pointer transition-colors"
                  >
                    {t("Mot de passe oublié ?", "Forgot password?")}
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full py-3 px-5 mt-2 bg-gradient-to-b from-[#17623D] to-[#0E4228] hover:from-[#145635] hover:to-[#0B3520] text-[#F7FAF8] text-sm font-medium shadow-[inset_0_1px_1px_rgba(255,255,255,0.28),0_10px_24px_rgba(13,63,39,0.28)] transition-all disabled:opacity-60 cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {loading
                    ? mode === "login"
                      ? t("Connexion…", "Signing in…")
                      : t("Création…", "Creating…")
                    : mode === "login"
                      ? t("Se connecter", "Sign in")
                      : t("Créer mon compte", "Create account")}
                </span>
              </button>
            </form>

            <div className="relative mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="liquid-glass-btn flex-1 inline-flex items-center justify-center gap-2 rounded-full py-2.5 px-4 text-xs font-medium text-[#1B231E] transition disabled:opacity-60 cursor-pointer"
              >
                <GoogleIcon />
                <span>Google</span>
              </button>
              <button
                type="button"
                onClick={handleAppleLogin}
                disabled={loading}
                className="liquid-glass-btn flex-1 inline-flex items-center justify-center gap-2 rounded-full py-2.5 px-4 text-xs font-medium text-[#1B231E] transition disabled:opacity-60 cursor-pointer"
              >
                <AppleIcon />
                <span>Apple</span>
              </button>
            </div>

            <p className="relative mt-4 text-center text-xs text-[#3C4940]">
              <button
                type="button"
                onClick={() => switchMode(mode === "login" ? "register" : "login")}
                className="font-medium text-[#145937] hover:text-[#0D3F27] underline underline-offset-2 cursor-pointer transition-colors"
              >
                {mode === "login"
                  ? t("Créer un compte", "Create an account")
                  : t("Déjà un compte ? Se connecter", "Already have an account? Sign in")}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
