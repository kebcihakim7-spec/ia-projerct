import { useState, type FormEvent } from "react";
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
import authBgImage from "../assets/images/auth_library_deepfocus_4k.jpg";

type AuthMode = "login" | "register";

interface AuthScreenProps {
  onRegisterGuardChange?: (blocked: boolean) => void;
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    typeof err === "object" && err !== null && "code" in err
      ? String((err as { code: unknown }).code)
      : "";
  switch (code) {
    case "auth/operation-not-allowed":
      return "Ce mode de connexion n'est pas encore activé dans Firebase Authentication. Utilise Google en attendant ou active-le dans la console Firebase.";
    case "auth/email-already-in-use":
      return "Un compte existe déjà avec cette adresse e-mail. Connecte-toi plutôt.";
    case "auth/invalid-email":
      return "Adresse e-mail invalide.";
    case "auth/weak-password":
      return "Le mot de passe doit contenir au moins 6 caractères.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "E-mail ou mot de passe incorrect.";
    case "auth/too-many-requests":
      return "Trop de tentatives. Patiente un instant avant de réessayer.";
    case "auth/popup-closed-by-user":
      return "Fenêtre de connexion fermée avant la fin.";
    default:
      return err instanceof Error ? err.message : "Une erreur est survenue lors de l'authentification.";
  }
}

function EtudeLabLogo() {
  return (
    <svg viewBox="0 0 64 56" className="w-12 h-11 shrink-0" aria-hidden="true">
      {/* Sprouting green leaves */}
      <path
        d="M32 30 C30 16, 17 9, 8 10 C8 22, 18 30, 32 30 Z"
        fill="#4E8A55"
      />
      <path
        d="M32 30 C32 19, 23 13, 12 12"
        fill="none"
        stroke="#A4D1A2"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M32 28 C34 14, 47 5, 58 6 C57 19, 46 28, 32 28 Z"
        fill="#72B456"
      />
      <path
        d="M32 28 C34 17, 44 10, 54 8"
        fill="none"
        stroke="#CBE8B8"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.75"
      />
      {/* Open book cover */}
      <path
        d="M6 34 C16 32, 26 35, 32 41 C38 35, 48 32, 58 34 L55 50 C45 48, 37 50, 32 54 C27 50, 19 48, 9 50 Z"
        fill="#1E4D31"
      />
      {/* Left cream page */}
      <path
        d="M10 31 C19 29, 27 32, 32 38 L32 49 C26 45, 18 44, 10 46 Z"
        fill="#F4F0E5"
      />
      {/* Right cream page */}
      <path
        d="M54 31 C45 29, 37 32, 32 38 L32 49 C38 45, 46 44, 54 46 Z"
        fill="#E9E3D3"
      />
      {/* Subtle page lines */}
      <path
        d="M15 36 C20 35, 25 36, 29 39 M15 40 C20 39, 25 40, 29 43 M49 36 C44 35, 39 36, 35 39 M49 40 C44 39, 39 40, 35 43"
        fill="none"
        stroke="#8B8472"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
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
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-white shrink-0" aria-hidden="true">
      <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
    </svg>
  );
}

export function AuthScreen({ onRegisterGuardChange }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);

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
    if (!email.trim() || !password) {
      setError("Saisis ton e-mail et ton mot de passe.");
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
      setError("Complète ton adresse e-mail et ton mot de passe.");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    setError(null);
    setNotice(null);
    // Block auto-login so account creation ALWAYS returns strictly to the login form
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
      setNotice(
        "Compte créé avec succès ! Connecte-toi maintenant avec tes identifiants. Pense aussi à valider l'e-mail reçu."
      );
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
      setError("Indique d'abord ton adresse e-mail pour recevoir le lien de réinitialisation.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice("Un e-mail de réinitialisation a été envoyé à " + email.trim() + ".");
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 h-screen w-screen overflow-hidden bg-[#2A251F] select-none">
      {/* Crystal-clear deep-focus sunlit library, open book with mossy roots & lush flowering green tree */}
      <img
        src={authBgImage}
        alt="Livre ouvert sur un bureau en bois ensoleillé d'où pousse un arbre verdoyant"
        decoding="sync"
        className="w-full h-full object-cover object-left lg:object-center pointer-events-none"
      />

      {/* Right-aligned translucent warm smoked-glass authentication card */}
      <div className="absolute inset-0 z-10 flex items-center justify-center lg:justify-end px-4 sm:px-8 lg:pr-[3.5vw]">
        <div className="w-full max-w-[376px] rounded-[20px] bg-[#241E18]/68 backdrop-blur-[6px] border border-white/24 shadow-[0_24px_60px_rgba(18,14,10,0.44)] px-7 py-7 space-y-4 animate-portal-bloom">
          {/* Brand Logo */}
          <div className="flex items-center justify-center gap-3 pb-1">
            <EtudeLabLogo />
            <div className="leading-tight">
              <div className="font-display text-[30px] font-bold tracking-tight text-white">
                Étude Lab
              </div>
              <div className="text-[11px] text-white/80 font-normal">
                Votre espace d'apprentissage
              </div>
            </div>
          </div>

          {/* Section Title */}
          <h1 className="font-display text-lg font-semibold text-white pt-1">
            {mode === "login" ? "Connexion" : "Créer un compte"}
          </h1>

          {notice && (
            <div className="flex items-start gap-2 rounded-lg bg-[#1E5637]/80 border border-[#6EE09B]/45 px-3 py-2 text-xs text-white">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#7CF0A8]" />
              <span className="leading-snug">{notice}</span>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-[#5A1E1E]/85 border border-[#FCA5A5]/45 px-3 py-2 text-xs text-[#FEE2E2] leading-snug">
              {error}
            </div>
          )}

          <form
            onSubmit={mode === "login" ? handleLogin : handleRegister}
            className="space-y-3"
          >
            {mode === "register" && (
              <div className="space-y-1">
                <label htmlFor="auth-name" className="block text-xs font-medium text-white/90">
                  Nom complet (optionnel)
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-white/70 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Votre nom"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-white/14 border border-white/30 text-white placeholder:text-white/60 focus:outline-none focus:border-white/70 focus:bg-white/20 transition"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="auth-email" className="block text-xs font-medium text-white/90">
                Adresse e-mail
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-white/75 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre.email@etudelab.com"
                  autoComplete="email"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-white/14 border border-white/30 text-white placeholder:text-white/60 focus:outline-none focus:border-white/70 focus:bg-white/20 transition"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="auth-password" className="block text-xs font-medium text-white/90">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-white/75 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="auth-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className="w-full pl-9 pr-9 py-2.5 text-sm rounded-lg bg-white/14 border border-white/30 text-white placeholder:text-white/60 focus:outline-none focus:border-white/70 focus:bg-white/20 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white cursor-pointer"
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === "register" && (
              <div className="space-y-1">
                <label htmlFor="auth-confirm" className="block text-xs font-medium text-white/90">
                  Confirmer le mot de passe
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-white/75 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="auth-confirm"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="new-password"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-white/14 border border-white/30 text-white placeholder:text-white/60 focus:outline-none focus:border-white/70 focus:bg-white/20 transition"
                  />
                </div>
              </div>
            )}

            {mode === "login" && (
              <div className="flex items-center justify-between pt-0.5 text-xs text-white/90">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-3.5 h-3.5 rounded border-white/50 bg-transparent accent-[#248A56] cursor-pointer"
                  />
                  <span>Se souvenir de moi</span>
                </label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="underline underline-offset-2 text-white/85 hover:text-white cursor-pointer"
                >
                  Mot de passe oublié ?
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 mt-1 rounded-lg bg-gradient-to-b from-[#2A9860] to-[#1E7C4D] hover:from-[#258B57] hover:to-[#186840] text-white text-sm font-semibold shadow-[0_6px_18px_rgba(30,124,77,0.36)] transition-all disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {loading
                  ? mode === "login"
                    ? "Connexion…"
                    : "Création du compte…"
                  : mode === "login"
                    ? "Se connecter"
                    : "Créer mon compte"}
              </span>
            </button>
          </form>

          {/* Switch between Login & Register */}
          <p className="text-center text-xs text-white/85">
            {mode === "login" ? "Pas encore de compte ? " : "Déjà un compte ? "}
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
              className="font-semibold text-[#6EE09B] hover:text-[#98F0B9] underline underline-offset-2 cursor-pointer"
            >
              {mode === "login" ? "Créer un compte" : "Se connecter"}
            </button>
          </p>

          {/* Social sign-in divider */}
          <div className="flex items-center gap-3 text-[11px] text-white/75 pt-0.5">
            <span className="h-px flex-1 bg-white/25" />
            <span>Ou se connecter avec</span>
            <span className="h-px flex-1 bg-white/25" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-white/12 hover:bg-white/20 border border-white/28 text-white text-xs font-medium transition disabled:opacity-60 cursor-pointer"
            >
              <GoogleIcon />
              <span>Google</span>
            </button>
            <button
              type="button"
              onClick={handleAppleLogin}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-white/12 hover:bg-white/20 border border-white/28 text-white text-xs font-medium transition disabled:opacity-60 cursor-pointer"
            >
              <AppleIcon />
              <span>Apple</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
