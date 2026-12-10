"use client";

import { useQuery } from "./use-query";
import { apiGet } from "@/lib/api";
import type { StaffMember } from "@/lib/types";

export function useStaff() {
  const q = useQuery("staff-assignable", (signal) => apiGet<StaffMember[]>("/admin/staff/assignable", undefined, signal));
  return { staff: q.data ?? [], loading: q.loading, error: q.error };
}
