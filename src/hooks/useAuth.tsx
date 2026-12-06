import { createContext, useContext, useEffect, useState, ReactNode } from "react";

// Inloggen gebeurt via Cloudflare Access, dat /admin en /api/admin/* afschermt.
// Hier vragen we alleen aan de API wie er (eventueel) ingelogd is.

interface AdminUser {
  email: string;
}

interface AuthContextValue {
  user: AdminUser | null;
  isAdmin: boolean;
  loading: boolean;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/me", { headers: { accept: "application/json" }, redirect: "manual" })
      .then(async (res) => {
        if (!res.ok) return null;
        const body = (await res.json()) as { email?: string };
        return body.email ? { email: body.email } : null;
      })
      .catch(() => null)
      .then((u) => {
        if (cancelled) return;
        setUser(u);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signOut = () => {
    // Uitloggen bij Cloudflare Access; daarna terug naar de startpagina.
    window.location.href = "/cdn-cgi/access/logout";
  };

  return (
    <AuthContext.Provider value={{ user, isAdmin: !!user, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
