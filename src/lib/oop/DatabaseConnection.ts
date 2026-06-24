/**
 * Singleton Pattern — wraps the single Supabase client used across the app.
 * Demonstrates: Encapsulation, Singleton.
 */
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

export class DatabaseConnection {
  private static instance: DatabaseConnection | null = null;
  private readonly client: SupabaseClient;

  private constructor() {
    this.client = supabase as unknown as SupabaseClient;
  }

  public static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  public getClient(): SupabaseClient {
    return this.client;
  }
}

export const db = () => DatabaseConnection.getInstance().getClient();
