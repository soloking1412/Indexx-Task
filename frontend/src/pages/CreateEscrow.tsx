import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAccount } from "wagmi";
import { isAddress } from "viem";
import { useEscrowFactory } from "../hooks/useEscrowFactory";
import toast from "react-hot-toast";

interface MilestoneInput {
  amount: string;
  description: string;
  deadline: string;
}

export function CreateEscrow() {
  const navigate = useNavigate();
  const { isConnected } = useAccount();
  const { createEscrow, isPending, isConfirming, isSuccess, error, hash } =
    useEscrowFactory();

  const [freelancer, setFreelancer] = useState("");
  const [milestones, setMilestones] = useState<MilestoneInput[]>([
    { amount: "", description: "", deadline: "" },
  ]);

  useEffect(() => {
    if (isSuccess && hash) {
      toast.success("Escrow created successfully");
      navigate("/");
    }
    if (error) {
      toast.error(error.message.split("\n")[0]);
    }
  }, [isSuccess, error, hash, navigate]);

  const addMilestone = () => {
    setMilestones([...milestones, { amount: "", description: "", deadline: "" }]);
  };

  const removeMilestone = (index: number) => {
    if (milestones.length > 1) {
      setMilestones(milestones.filter((_, i) => i !== index));
    }
  };

  const updateMilestone = (
    index: number,
    field: keyof MilestoneInput,
    value: string
  ) => {
    const updated = [...milestones];
    updated[index][field] = value;
    setMilestones(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!isAddress(freelancer)) {
      toast.error("Invalid freelancer address");
      return;
    }

    const amounts = milestones.map((m) => m.amount);
    const descriptions = milestones.map((m) => m.description);
    const deadlines = milestones.map((m) =>
      m.deadline ? BigInt(Math.floor(new Date(m.deadline).getTime() / 1000)) : 0n
    );

    if (amounts.some((a) => !a || parseFloat(a) <= 0)) {
      toast.error("All milestones must have a valid amount");
      return;
    }

    if (descriptions.some((d) => !d.trim())) {
      toast.error("All milestones must have a description");
      return;
    }

    createEscrow(freelancer as `0x${string}`, amounts, deadlines, descriptions);
  };

  const totalAmount = milestones.reduce(
    (sum, m) => sum + (parseFloat(m.amount) || 0),
    0
  );

  const isLoading = isPending || isConfirming;

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h2 className="text-2xl font-bold text-white mb-4">
          Connect Your Wallet
        </h2>
        <p className="text-gray-400">
          Use the Connect Wallet button in the top right to create an escrow
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold text-white mb-6">Create Escrow</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-white mb-4">
            Freelancer Details
          </h2>
          <div>
            <label className="label">Freelancer Address</label>
            <input
              type="text"
              value={freelancer}
              onChange={(e) => setFreelancer(e.target.value)}
              placeholder="0x..."
              className="input font-mono"
              required
            />
          </div>
        </div>

        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Milestones</h2>
            <button
              type="button"
              onClick={addMilestone}
              className="btn btn-secondary text-sm"
            >
              Add Milestone
            </button>
          </div>

          <div className="space-y-4">
            {milestones.map((milestone, index) => (
              <div
                key={index}
                className="p-4 bg-gray-700 rounded-lg space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-300">
                    Milestone {index + 1}
                  </span>
                  {milestones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMilestone(index)}
                      className="text-red-400 hover:text-red-300 text-sm"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Amount (ETH)</label>
                    <input
                      type="number"
                      step="0.001"
                      min="0"
                      value={milestone.amount}
                      onChange={(e) =>
                        updateMilestone(index, "amount", e.target.value)
                      }
                      placeholder="0.0"
                      className="input"
                      required
                    />
                  </div>
                  <div>
                    <label className="label">Deadline (optional)</label>
                    <input
                      type="date"
                      value={milestone.deadline}
                      onChange={(e) =>
                        updateMilestone(index, "deadline", e.target.value)
                      }
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="label">Description</label>
                  <input
                    type="text"
                    value={milestone.description}
                    onChange={(e) =>
                      updateMilestone(index, "description", e.target.value)
                    }
                    placeholder="e.g., Design phase"
                    className="input"
                    required
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-4 border-t border-gray-600">
            <div className="flex justify-between text-lg">
              <span className="text-gray-300">Total Amount</span>
              <span className="font-bold text-white">{totalAmount} ETH</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full btn btn-primary py-3 text-lg"
        >
          {isLoading ? "Creating..." : "Create Escrow"}
        </button>
      </form>
    </div>
  );
}
