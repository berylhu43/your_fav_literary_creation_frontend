import { NavLink, Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

const LINKS = [
  { to: "/", label: "Recommend", end: true },
  { to: "/discovery", label: "Discover", end: false },
  { to: "/records", label: "My Records", end: false },
];

function NavItem({ to, label, end }: { to: string; label: string; end: boolean }) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          "relative font-mono text-[0.72rem] uppercase tracking-[0.1em] transition-colors",
          "after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-accent after:transition-transform after:duration-200",
          isActive
            ? "text-ink after:scale-x-100"
            : "text-muted hover:text-ink",
        )
      }
    >
      {label}
    </NavLink>
  );
}

export function Nav() {
  const { isAuthenticated, username, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-8 gap-y-3 px-6 py-4">
        {/* Wordmark */}
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/ledger.svg" alt="" className="size-6" aria-hidden />
          <span className="font-serif text-[1.35rem] leading-none tracking-[-0.02em] text-ink">
            Ledger
          </span>
        </Link>

        <nav className="flex items-center gap-6" aria-label="Primary">
          {LINKS.map((link) => (
            <NavItem key={link.to} {...link} />
          ))}
        </nav>

        {/* Auth cluster, pushed to the far right */}
        <div className="ml-auto flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <span className="meta hidden sm:inline">{username}</span>
              <button
                onClick={() => void logout()}
                className="font-mono text-[0.72rem] uppercase tracking-[0.1em] text-muted transition-colors hover:text-ink"
              >
                Sign out
              </button>
            </>
          ) : (
            <NavLink
              to="/login"
              className="font-mono text-[0.72rem] uppercase tracking-[0.1em] text-accent transition-colors hover:text-ink"
            >
              Log in
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
}
