import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSupabase } from "@/lib/supabaseClient";
import {
  DEFAULT_FINANCE_SETTINGS,
  normalizeFinanceSettings,
  type FinanceSettings,
} from "./settings";

/**
 * Database access for payment settings. Every read tolerates the
 * `mortgage_financials.sql` migration not having run yet: the site then uses
 * code defaults and Admin explains what is pending.
 */

export interface FinanceSettingsState {
  settings: FinanceSettings;
  /** site_settings table exists (migration applied). */
  tableReady: boolean;
  /** A saved settings row exists. */
  stored: boolean;
  updatedAt?: string;
}

const DEFAULT_STATE: FinanceSettingsState = {
  settings: DEFAULT_FINANCE_SETTINGS,
  tableReady: false,
  stored: false,
};

export function useFinanceSettings(): FinanceSettingsState & { ready: boolean } {
  const q = useQuery({
    queryKey: ["site_settings", "finance"],
    queryFn: async (): Promise<FinanceSettingsState> => {
      const supabase = getSupabase();
      if (!supabase) return DEFAULT_STATE;
      const { data, error } = await supabase
        .from("site_settings")
        .select("value, updated_at")
        .eq("key", "finance")
        .maybeSingle();
      if (error) return DEFAULT_STATE;
      return {
        settings: normalizeFinanceSettings(data?.value),
        tableReady: true,
        stored: !!data,
        updatedAt: (data as { updated_at?: string } | null)?.updated_at,
      };
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
  return { ...(q.data ?? DEFAULT_STATE), ready: q.isFetched || q.isError };
}

export function useSaveFinanceSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (settings: FinanceSettings) => {
      const supabase = getSupabase();
      if (!supabase) throw new Error("Supabase is not configured yet.");
      const { error } = await supabase
        .from("site_settings")
        .upsert({ key: "finance", value: settings }, { onConflict: "key" });
      if (error) {
        if (isMissingSchemaError(error))
          throw new Error(MIGRATION_PENDING_MESSAGE);
        throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["site_settings"] }),
  });
}

export const MIGRATION_PENDING_MESSAGE =
  "Payment fields are not saved yet: run supabase/mortgage_financials.sql in the Supabase SQL Editor (project pdlecpunupzyqreocjnn). Other fields saved normally.";

export function isMissingSchemaError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "42703" ||
    error.code === "42P01" ||
    error.code === "PGRST204" ||
    error.code === "PGRST205" ||
    /financials|site_settings|schema cache|does not exist/i.test(error.message || "")
  );
}

const columnProbe = new Map<string, Promise<boolean>>();

/** True once `<table>.financials` exists. Cached per page load. */
export function financialsColumnReady(table: "listings" | "showcase_homes"): Promise<boolean> {
  const cached = columnProbe.get(table);
  if (cached) return cached;
  const supabase = getSupabase();
  const probe = supabase
    ? Promise.resolve(supabase.from(table).select("financials").limit(1)).then(
        ({ error }) => !error,
        () => false,
      )
    : Promise.resolve(false);
  columnProbe.set(table, probe);
  return probe;
}

export function resetFinancialsProbe(): void {
  columnProbe.clear();
}

export function useFinancialsSchema(table: "listings" | "showcase_homes") {
  return useQuery({
    queryKey: ["schema", "financials", table],
    queryFn: () => financialsColumnReady(table),
    staleTime: Infinity,
  });
}

/**
 * Drop `financials` from a write payload when the column does not exist yet,
 * so saving the rest of the record still works before the migration.
 */
export async function prepareFinancialsWrite<T extends { financials?: unknown }>(
  table: "listings" | "showcase_homes",
  row: T,
): Promise<{ row: T; financialsSkipped: boolean }> {
  if (!("financials" in row)) return { row, financialsSkipped: false };
  if (await financialsColumnReady(table)) return { row, financialsSkipped: false };
  const { financials: _f, ...rest } = row;
  return { row: rest as T, financialsSkipped: true };
}
