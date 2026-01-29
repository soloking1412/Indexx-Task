import { Link } from "react-router-dom";
import { formatEther } from "viem";
import { useEscrow } from "../hooks/useEscrow";
import { DealStatusBadge } from "./StatusBadge";

interface EscrowCardProps {
  address: `0x${string}`;
  role: "client" | "freelancer" | "arbitrator";
}

export function EscrowCard({ address, role }: EscrowCardProps) {
  const { deal, milestoneCount } = useEscrow(address);

  if (!deal) {
    return (
      <div className="card animate-pulse">
        <div className="h-4 bg-gray-700 rounded w-1/2 mb-4"></div>
        <div className="h-4 bg-gray-700 rounded w-3/4"></div>
      </div>
    );
  }

  const shortenAddress = (addr: string) =>
    `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const otherParty = role === "client" ? deal.freelancer : deal.client;

  return (
    <Link to={`/escrow/${address}`} className="block">
      <div className="card hover:border-gray-600 transition-colors cursor-pointer">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Escrow</p>
            <p className="font-mono text-sm text-gray-300">
              {shortenAddress(address)}
            </p>
          </div>
          <DealStatusBadge status={deal.status} />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">
              {role === "client" ? "Freelancer" : "Client"}
            </span>
            <span className="font-mono text-gray-300">
              {shortenAddress(otherParty)}
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Total Amount</span>
            <span className="font-medium text-white">
              {formatEther(deal.totalAmount)} ETH
            </span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Milestones</span>
            <span className="text-gray-300">{milestoneCount?.toString()}</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Released</span>
            <span className="text-green-400">
              {formatEther(deal.releasedAmount)} ETH
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
