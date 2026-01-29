import { formatEther } from "viem";
import { useAccount } from "wagmi";
import { useMilestone, useEscrowActions, useEscrow } from "../hooks/useEscrow";
import { MilestoneStatusBadge } from "./StatusBadge";
import { MilestoneStatus, DealStatus } from "../types";
import { useEffect } from "react";
import toast from "react-hot-toast";

interface MilestoneItemProps {
  escrowAddress: `0x${string}`;
  index: number;
  onRefresh: () => void;
}

export function MilestoneItem({ escrowAddress, index, onRefresh }: MilestoneItemProps) {
  const { address } = useAccount();
  const { milestone, refetch } = useMilestone(escrowAddress, index);
  const { deal } = useEscrow(escrowAddress);
  const {
    submitMilestone,
    approveMilestone,
    disputeMilestone,
    resolveDispute,
    isPending,
    isConfirming,
    isSuccess,
    error,
    reset,
  } = useEscrowActions(escrowAddress);

  const isClient = address?.toLowerCase() === deal?.client.toLowerCase();
  const isFreelancer = address?.toLowerCase() === deal?.freelancer.toLowerCase();
  const isArbitrator = address?.toLowerCase() === deal?.arbitrator.toLowerCase();

  useEffect(() => {
    if (isSuccess) {
      toast.success("Transaction confirmed");
      refetch();
      onRefresh();
      reset();
    }
    if (error) {
      toast.error(error.message.split("\n")[0]);
      reset();
    }
  }, [isSuccess, error, refetch, onRefresh, reset]);

  if (!milestone || !deal) {
    return (
      <div className="p-4 bg-gray-700 rounded-lg animate-pulse">
        <div className="h-4 bg-gray-600 rounded w-1/2"></div>
      </div>
    );
  }

  const canSubmit =
    isFreelancer &&
    milestone.status === MilestoneStatus.PENDING &&
    deal.status === DealStatus.ACTIVE;

  const canApprove =
    isClient &&
    milestone.status === MilestoneStatus.SUBMITTED &&
    (deal.status === DealStatus.ACTIVE || deal.status === DealStatus.DISPUTED);

  const canDispute =
    (isClient || isFreelancer) &&
    (milestone.status === MilestoneStatus.PENDING ||
      milestone.status === MilestoneStatus.SUBMITTED) &&
    (deal.status === DealStatus.ACTIVE || deal.status === DealStatus.DISPUTED);

  const canResolve =
    isArbitrator && milestone.status === MilestoneStatus.DISPUTED;

  const isLoading = isPending || isConfirming;

  return (
    <div className="p-4 bg-gray-700 rounded-lg">
      <div className="flex items-start justify-between mb-3">
        <div>
          <span className="text-xs text-gray-400">Milestone {index + 1}</span>
          <h4 className="font-medium text-white">{milestone.description}</h4>
        </div>
        <MilestoneStatusBadge status={milestone.status} />
      </div>

      <div className="flex items-center justify-between mb-4">
        <span className="text-gray-400">Amount</span>
        <span className="font-medium text-white">
          {formatEther(milestone.amount)} ETH
        </span>
      </div>

      {milestone.deadline > 0n && (
        <div className="flex items-center justify-between mb-4">
          <span className="text-gray-400">Deadline</span>
          <span className="text-gray-300">
            {new Date(Number(milestone.deadline) * 1000).toLocaleDateString()}
          </span>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canSubmit && (
          <button
            onClick={() => submitMilestone(index)}
            disabled={isLoading}
            className="btn btn-primary text-sm"
          >
            {isLoading ? "Processing..." : "Submit"}
          </button>
        )}

        {canApprove && (
          <button
            onClick={() => approveMilestone(index)}
            disabled={isLoading}
            className="btn btn-success text-sm"
          >
            {isLoading ? "Processing..." : "Approve"}
          </button>
        )}

        {canDispute && (
          <button
            onClick={() => disputeMilestone(index)}
            disabled={isLoading}
            className="btn btn-danger text-sm"
          >
            {isLoading ? "Processing..." : "Dispute"}
          </button>
        )}

        {canResolve && (
          <>
            <button
              onClick={() => resolveDispute(index, true)}
              disabled={isLoading}
              className="btn btn-success text-sm"
            >
              {isLoading ? "Processing..." : "Release to Freelancer"}
            </button>
            <button
              onClick={() => resolveDispute(index, false)}
              disabled={isLoading}
              className="btn btn-secondary text-sm"
            >
              {isLoading ? "Processing..." : "Refund to Client"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
