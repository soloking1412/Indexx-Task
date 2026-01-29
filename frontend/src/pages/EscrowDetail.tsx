import { useParams } from "react-router-dom";
import { useAccount } from "wagmi";
import { formatEther } from "viem";
import { useEscrow, useEscrowActions } from "../hooks/useEscrow";
import { DealStatusBadge } from "../components/StatusBadge";
import { MilestoneItem } from "../components/MilestoneItem";
import { DealStatus } from "../types";
import { useEffect } from "react";
import toast from "react-hot-toast";

export function EscrowDetail() {
  const { address: escrowAddress } = useParams<{ address: string }>();
  const { address: userAddress } = useAccount();
  const { deal, milestoneCount, balance, refetch } = useEscrow(
    escrowAddress as `0x${string}`
  );
  const {
    deposit,
    accept,
    cancel,
    isPending,
    isConfirming,
    isSuccess,
    error,
    reset,
  } = useEscrowActions(escrowAddress as `0x${string}`);

  const isClient = userAddress?.toLowerCase() === deal?.client.toLowerCase();
  const isFreelancer =
    userAddress?.toLowerCase() === deal?.freelancer.toLowerCase();
  const isArbitrator =
    userAddress?.toLowerCase() === deal?.arbitrator.toLowerCase();

  useEffect(() => {
    if (isSuccess) {
      toast.success("Transaction confirmed");
      refetch();
      reset();
    }
    if (error) {
      toast.error(error.message.split("\n")[0]);
      reset();
    }
  }, [isSuccess, error, refetch, reset]);

  if (!deal) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-700 rounded w-1/3"></div>
        <div className="card">
          <div className="h-4 bg-gray-700 rounded w-1/2 mb-4"></div>
          <div className="h-4 bg-gray-700 rounded w-3/4"></div>
        </div>
      </div>
    );
  }

  const shortenAddress = (addr: string) =>
    `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  const canDeposit = isClient && deal.status === DealStatus.CREATED;
  const canAccept = isFreelancer && deal.status === DealStatus.FUNDED;
  const canCancel =
    isClient &&
    (deal.status === DealStatus.CREATED || deal.status === DealStatus.FUNDED);

  const isLoading = isPending || isConfirming;

  const handleDeposit = () => {
    deposit(deal.totalAmount);
  };

  const milestoneIndices = Array.from(
    { length: Number(milestoneCount || 0) },
    (_, i) => i
  );

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Escrow Details</h1>
          <p className="font-mono text-gray-400">{escrowAddress}</p>
        </div>
        <DealStatusBadge status={deal.status} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Parties</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Client</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-300">
                    {shortenAddress(deal.client)}
                  </span>
                  {isClient && (
                    <span className="px-2 py-0.5 bg-blue-600 rounded text-xs">
                      You
                    </span>
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Freelancer</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-300">
                    {shortenAddress(deal.freelancer)}
                  </span>
                  {isFreelancer && (
                    <span className="px-2 py-0.5 bg-blue-600 rounded text-xs">
                      You
                    </span>
                  )}
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Arbitrator</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-gray-300">
                    {shortenAddress(deal.arbitrator)}
                  </span>
                  {isArbitrator && (
                    <span className="px-2 py-0.5 bg-purple-600 rounded text-xs">
                      You
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">
              Milestones ({milestoneCount?.toString()})
            </h2>
            <div className="space-y-3">
              {milestoneIndices.map((index) => (
                <MilestoneItem
                  key={index}
                  escrowAddress={escrowAddress as `0x${string}`}
                  index={index}
                  onRefresh={refetch}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Financials</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Amount</span>
                <span className="font-medium text-white">
                  {formatEther(deal.totalAmount)} ETH
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Balance</span>
                <span className="font-medium text-yellow-400">
                  {formatEther(balance || 0n)} ETH
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Released</span>
                <span className="font-medium text-green-400">
                  {formatEther(deal.releasedAmount)} ETH
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Refunded</span>
                <span className="font-medium text-purple-400">
                  {formatEther(deal.refundedAmount)} ETH
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Actions</h2>
            <div className="space-y-3">
              {canDeposit && (
                <button
                  onClick={handleDeposit}
                  disabled={isLoading}
                  className="w-full btn btn-primary"
                >
                  {isLoading
                    ? "Processing..."
                    : `Deposit ${formatEther(deal.totalAmount)} ETH`}
                </button>
              )}

              {canAccept && (
                <button
                  onClick={() => accept()}
                  disabled={isLoading}
                  className="w-full btn btn-success"
                >
                  {isLoading ? "Processing..." : "Accept Deal"}
                </button>
              )}

              {canCancel && (
                <button
                  onClick={() => cancel()}
                  disabled={isLoading}
                  className="w-full btn btn-danger"
                >
                  {isLoading ? "Processing..." : "Cancel Deal"}
                </button>
              )}

              {!canDeposit && !canAccept && !canCancel && (
                <p className="text-gray-400 text-sm text-center">
                  No actions available
                </p>
              )}
            </div>
          </div>

          <div className="card">
            <h2 className="text-lg font-semibold text-white mb-4">Timeline</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-400">Created</span>
                <span className="text-gray-300">
                  {new Date(Number(deal.createdAt) * 1000).toLocaleString()}
                </span>
              </div>
              {deal.acceptedAt > 0n && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Accepted</span>
                  <span className="text-gray-300">
                    {new Date(Number(deal.acceptedAt) * 1000).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
