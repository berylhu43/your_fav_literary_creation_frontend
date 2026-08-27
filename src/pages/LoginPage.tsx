import { useState, type FormEvent } from "react";
import { useLocation, useNavigate, type Location } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Mode = "login" | "register";

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation() as Location & { state?: { from?: Location } };
  const from = location.state?.from?.pathname ?? "/";

  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(username, password);
      } else {
        await register(username, password, email);
      }
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(
          err.status === 400 && mode === "login"
            ? "That username and password don't match. Try again."
            : err.message,
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
      setSubmitting(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <div className="mx-auto max-w-sm py-8">
      <p className="eyebrow mb-4">
        {mode === "login" ? "Sign in" : "New account"}
      </p>
      <h1 className="text-4xl leading-[1.05]">
        {mode === "login" ? (
          <>Return to your ledger.</>
        ) : (
          <>Start your ledger.</>
        )}
      </h1>
      <p className="mt-3 text-muted">
        {mode === "login"
          ? "Your records, ratings, and recommendations, right where you left them."
          : "One place for everything you've watched and read — and what to reach for next."}
      </p>

      <form onSubmit={handleSubmit} className="mt-10 space-y-6" noValidate>
        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <Input
            id="username"
            autoComplete="username"
            autoFocus
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
        </div>

        {mode === "register" && (
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        {error && (
          <p
            role="alert"
            className="border-l-2 border-danger/50 pl-3 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={submitting}
        >
          {submitting
            ? mode === "login"
              ? "Signing in"
              : "Creating account"
            : mode === "login"
              ? "Log in"
              : "Create account"}
        </Button>
      </form>

      <div className="mt-8 border-t border-line pt-6">
        {mode === "login" ? (
          <p className="text-sm text-muted">
            No account yet?{" "}
            <button
              type="button"
              onClick={() => switchMode("register")}
              className="text-accent underline-offset-4 hover:underline"
            >
              Create one
            </button>
          </p>
        ) : (
          <p className="text-sm text-muted">
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("login")}
              className="text-accent underline-offset-4 hover:underline"
            >
              Log in
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
