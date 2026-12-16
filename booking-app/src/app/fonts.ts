// One modern typeface per template, self-hosted by Next (downloaded at build time, no Google requests from visitors).
import { Baloo_2, Fredoka, Inter, Nunito, Outfit } from "next/font/google";

const fredoka = Fredoka({ subsets: ["latin"], variable: "--font-fredoka", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap" });
const baloo = Baloo_2({ subsets: ["latin"], variable: "--font-baloo", display: "swap" });

export const fontVariables = [fredoka, inter, outfit, nunito, baloo].map((f) => f.variable).join(" ");
