import {
  DealStatus,
  MilestoneStatus,
  DealStatusLabels,
  MilestoneStatusLabels,
  DealStatusColors,
  MilestoneStatusColors,
} from "../types";

interface DealStatusBadgeProps {
  status: DealStatus;
}

export function DealStatusBadge({ status }: DealStatusBadgeProps) {
  return (
    <span
      className={`px-2 py-1 rounded text-xs font-medium text-white ${DealStatusColors[status]}`}
    >
      {DealStatusLabels[status]}
    </span>
  );
}

interface MilestoneStatusBadgeProps {
  status: MilestoneStatus;
}

export function MilestoneStatusBadge({ status }: MilestoneStatusBadgeProps) {
  return (
    <span
      className={`px-2 py-1 rounded text-xs font-medium text-white ${MilestoneStatusColors[status]}`}
    >
      {MilestoneStatusLabels[status]}
    </span>
  );
}
