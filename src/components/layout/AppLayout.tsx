import { Outlet } from "react-router-dom";
import { Nav } from "./Nav";

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <Nav />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-12 md:py-16">
        <Outlet />
      </main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
          <span className="meta">Ledger</span>
          <span className="meta">watched · read · remembered</span>
        </div>
      </footer>
    </div>
  );
}
