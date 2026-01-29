import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import {sepolia} from "wagmi/chains";

export const config = getDefaultConfig({
  appName: "Escrow Milestones dApp",
  projectId: "90c5078858ca0a5398e5507db85884fc",
  chains: [ sepolia],
  ssr: false,
});

export const FACTORY_ADDRESS: Record<number, `0x${string}`> = {
  31337: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  11155111: "0x027C4357B1393B640021b20517Bf8Adda0682592",
  1: "0x0000000000000000000000000000000000000000",
};
