import { useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useChainId } from "wagmi";
import { escrowFactoryAbi } from "../abi/escrowFactory";
import { FACTORY_ADDRESS } from "../config/wagmi";
import { parseEther } from "viem";

export function useEscrowFactory() {
  const chainId = useChainId();
  const factoryAddress = FACTORY_ADDRESS[chainId] || FACTORY_ADDRESS[31337];

  const { data: escrowCount } = useReadContract({
    address: factoryAddress,
    abi: escrowFactoryAbi,
    functionName: "getEscrowCount",
  });

  const { data: defaultArbitrator } = useReadContract({
    address: factoryAddress,
    abi: escrowFactoryAbi,
    functionName: "defaultArbitrator",
  });

  const { writeContract, data: hash, isPending, error } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const createEscrow = (
    freelancer: `0x${string}`,
    milestoneAmounts: string[],
    milestoneDeadlines: bigint[],
    milestoneDescriptions: string[]
  ) => {
    const amounts = milestoneAmounts.map((a) => parseEther(a));
    writeContract({
      address: factoryAddress,
      abi: escrowFactoryAbi,
      functionName: "createEscrow",
      args: [freelancer, amounts, milestoneDeadlines, milestoneDescriptions],
    });
  };

  return {
    factoryAddress,
    escrowCount,
    defaultArbitrator,
    createEscrow,
    hash,
    isPending,
    isConfirming,
    isSuccess,
    error,
  };
}

export function useClientEscrows(address: `0x${string}` | undefined) {
  const chainId = useChainId();
  const factoryAddress = FACTORY_ADDRESS[chainId] || FACTORY_ADDRESS[31337];

  return useReadContract({
    address: factoryAddress,
    abi: escrowFactoryAbi,
    functionName: "getClientEscrows",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
}

export function useFreelancerEscrows(address: `0x${string}` | undefined) {
  const chainId = useChainId();
  const factoryAddress = FACTORY_ADDRESS[chainId] || FACTORY_ADDRESS[31337];

  return useReadContract({
    address: factoryAddress,
    abi: escrowFactoryAbi,
    functionName: "getFreelancerEscrows",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });
}
