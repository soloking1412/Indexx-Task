import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { escrowAbi } from "../abi/escrow";
import { Deal, Milestone, DealStatus, MilestoneStatus } from "../types";

export function useEscrow(address: `0x${string}` | undefined) {
  const { data: dealData, refetch: refetchDeal } = useReadContract({
    address,
    abi: escrowAbi,
    functionName: "getDeal",
    query: { enabled: !!address },
  });

  const { data: milestoneCount, refetch: refetchCount } = useReadContract({
    address,
    abi: escrowAbi,
    functionName: "getMilestoneCount",
    query: { enabled: !!address },
  });

  const { data: balance, refetch: refetchBalance } = useReadContract({
    address,
    abi: escrowAbi,
    functionName: "getBalance",
    query: { enabled: !!address },
  });

  const deal: Deal | undefined = dealData
    ? {
        client: dealData.client as `0x${string}`,
        freelancer: dealData.freelancer as `0x${string}`,
        arbitrator: dealData.arbitrator as `0x${string}`,
        totalAmount: dealData.totalAmount,
        releasedAmount: dealData.releasedAmount,
        refundedAmount: dealData.refundedAmount,
        createdAt: dealData.createdAt,
        acceptedAt: dealData.acceptedAt,
        status: dealData.status as DealStatus,
      }
    : undefined;

  const refetch = () => {
    refetchDeal();
    refetchCount();
    refetchBalance();
  };

  return { deal, milestoneCount, balance, refetch };
}

export function useMilestone(address: `0x${string}` | undefined, index: number) {
  const { data, refetch } = useReadContract({
    address,
    abi: escrowAbi,
    functionName: "getMilestone",
    args: [BigInt(index)],
    query: { enabled: !!address && index >= 0 },
  });

  const milestone: Milestone | undefined = data
    ? {
        amount: data.amount,
        deadline: data.deadline,
        status: data.status as MilestoneStatus,
        description: data.description,
      }
    : undefined;

  return { milestone, refetch };
}

export function useEscrowActions(address: `0x${string}` | undefined) {
  const { writeContract, data: hash, isPending, error, reset } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const deposit = (value: bigint) => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "deposit",
      value,
    });
  };

  const accept = () => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "accept",
    });
  };

  const cancel = () => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "cancel",
    });
  };

  const submitMilestone = (index: number) => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "submitMilestone",
      args: [BigInt(index)],
    });
  };

  const approveMilestone = (index: number) => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "approveMilestone",
      args: [BigInt(index)],
    });
  };

  const disputeMilestone = (index: number) => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "disputeMilestone",
      args: [BigInt(index)],
    });
  };

  const resolveDispute = (index: number, releaseToFreelancer: boolean) => {
    if (!address) return;
    writeContract({
      address,
      abi: escrowAbi,
      functionName: "resolveDispute",
      args: [BigInt(index), releaseToFreelancer],
    });
  };

  return {
    deposit,
    accept,
    cancel,
    submitMilestone,
    approveMilestone,
    disputeMilestone,
    resolveDispute,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
    reset,
  };
}
