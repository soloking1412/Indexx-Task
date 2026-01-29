import { Link, Outlet } from "react-router-dom";
import { ConnectButton } from "@rainbow-me/rainbowkit";

export function Layout() {
  return (
    <div className="min-h-screen bg-gray-900">
      <nav className="border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-8">
              <Link to="/" className="text-xl font-bold text-white">
                Escrow dApp
              </Link>
              <div className="flex gap-4">
                <Link
                  to="/"
                  className="text-gray-300 hover:text-white transition-colors"
                >
                  Dashboard
                </Link>
                <Link
                  to="/create"
                  className="text-gray-300 hover:text-white transition-colors"
                >
                  Create Escrow
                </Link>
              </div>
            </div>
            <ConnectButton />
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
