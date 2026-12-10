import type { Metadata } from "next";
import { StatisticsView } from "@/components/modules/statistics";

export const metadata: Metadata = { title: "Statistics" };
export default function Page() { return <StatisticsView />; }
