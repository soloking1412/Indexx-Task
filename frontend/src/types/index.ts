export enum DealStatus {
  CREATED = 0,
  FUNDED = 1,
  ACTIVE = 2,
  DISPUTED = 3,
  COMPLETED = 4,
  CANCELLED = 5,
}

export enum MilestoneStatus {
  PENDING = 0,
  SUBMITTED = 1,
  APPROVED = 2,
  DISPUTED = 3,
  REFUNDED = 4,
}

export interface Deal {
  client: `0x${string}`;
  freelancer: `0x${string}`;
  arbitrator: `0x${string}`;
  totalAmount: bigint;
  releasedAmount: bigint;
  refundedAmount: bigint;
  createdAt: bigint;
  acceptedAt: bigint;
  status: DealStatus;
}

export interface Milestone {
  amount: bigint;
  deadline: bigint;
  status: MilestoneStatus;
  description: string;
}

export interface EscrowFormData {
  freelancer: string;
  milestones: {
    amount: string;
    deadline: string;
    description: string;
  }[];
}

export const DealStatusLabels: Record<DealStatus, string> = {
  [DealStatus.CREATED]: "Created",
  [DealStatus.FUNDED]: "Funded",
  [DealStatus.ACTIVE]: "Active",
  [DealStatus.DISPUTED]: "Disputed",
  [DealStatus.COMPLETED]: "Completed",
  [DealStatus.CANCELLED]: "Cancelled",
};

export const MilestoneStatusLabels: Record<MilestoneStatus, string> = {
  [MilestoneStatus.PENDING]: "Pending",
  [MilestoneStatus.SUBMITTED]: "Submitted",
  [MilestoneStatus.APPROVED]: "Approved",
  [MilestoneStatus.DISPUTED]: "Disputed",
  [MilestoneStatus.REFUNDED]: "Refunded",
};

export const DealStatusColors: Record<DealStatus, string> = {
  [DealStatus.CREATED]: "bg-gray-500",
  [DealStatus.FUNDED]: "bg-yellow-500",
  [DealStatus.ACTIVE]: "bg-blue-500",
  [DealStatus.DISPUTED]: "bg-red-500",
  [DealStatus.COMPLETED]: "bg-green-500",
  [DealStatus.CANCELLED]: "bg-gray-600",
};

export const MilestoneStatusColors: Record<MilestoneStatus, string> = {
  [MilestoneStatus.PENDING]: "bg-gray-500",
  [MilestoneStatus.SUBMITTED]: "bg-yellow-500",
  [MilestoneStatus.APPROVED]: "bg-green-500",
  [MilestoneStatus.DISPUTED]: "bg-red-500",
  [MilestoneStatus.REFUNDED]: "bg-purple-500",
};
