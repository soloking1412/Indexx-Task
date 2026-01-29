import { useAccount } from "wagmi";
import { useClientEscrows, useFreelancerEscrows } from "../hooks/useEscrowFactory";
import { EscrowCard } from "../components/EscrowCard";

export function Dashboard() {
  const { address, isConnected } = useAccount();

  const { data: clientEscrows } = useClientEscrows(address);
  const { data: freelancerEscrows } = useFreelancerEscrows(address);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <h2 className="text-2xl font-bold text-white mb-4">
          Connect Your Wallet
        </h2>
        <p className="text-gray-400">
          Use the Connect Wallet button in the top right to view your escrows
        </p>
      </div>
    );
  }

  const hasClientEscrows = clientEscrows && clientEscrows.length > 0;
  const hasFreelancerEscrows = freelancerEscrows && freelancerEscrows.length > 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-gray-400">
          Manage your escrows as client or freelancer
        </p>
      </div>

      <section>
        <h2 className="text-xl font-semibold text-white mb-4">
          As Client ({clientEscrows?.length || 0})
        </h2>
        {hasClientEscrows ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clientEscrows.map((addr) => (
              <EscrowCard key={addr} address={addr} role="client" />
            ))}
          </div>
        ) : (
          <div className="card text-center py-8">
            <p className="text-gray-400">No escrows as client</p>
          </div>
        )}
      </section>

      <section>
        <h2 className="text-xl font-semibold text-white mb-4">
          As Freelancer ({freelancerEscrows?.length || 0})
        </h2>
        {hasFreelancerEscrows ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {freelancerEscrows.map((addr) => (
              <EscrowCard key={addr} address={addr} role="freelancer" />
            ))}
          </div>
        ) : (
          <div className="card text-center py-8">
            <p className="text-gray-400">No escrows as freelancer</p>
          </div>
        )}
      </section>
    </div>
  );
}
