/**
 * Hand-written to match supabase/migrations. Regenerate any time with:
 *   npx supabase gen types typescript --project-id <ref> > src/lib/database.types.ts
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type HabitCategory = "learning" | "work";
export type ReminderTone = "gentle" | "direct" | "cheeky";
export type ReviewSource = "ai" | "local";
export type Platform = "ios" | "android";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string | null;
          avatar_url: string | null;
          identity_statement: string;
          reminder_time: string;
          reminder_enabled: boolean;
          reminder_tone: ReminderTone;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string | null;
          avatar_url?: string | null;
          identity_statement?: string;
          reminder_time?: string;
          reminder_enabled?: boolean;
          reminder_tone?: ReminderTone;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      habits: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: HabitCategory;
          cue: string | null;
          routine: string | null;
          reward: string | null;
          created_at: string;
          archived_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category: HabitCategory;
          cue?: string | null;
          routine?: string | null;
          reward?: string | null;
          created_at?: string;
          archived_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["habits"]["Insert"]>;
        Relationships: [];
      };
      daily_logs: {
        Row: {
          id: string;
          user_id: string;
          habit_id: string;
          date: string;
          completed: boolean;
          forgiven: boolean;
          reflection: string | null;
          completed_at: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          habit_id: string;
          date: string;
          completed?: boolean;
          forgiven?: boolean;
          reflection?: string | null;
          completed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["daily_logs"]["Insert"]>;
        Relationships: [];
      };
      mood_logs: {
        Row: {
          id: string;
          user_id: string;
          date: string;
          mood: number;
        };
        Insert: {
          id?: string;
          user_id: string;
          date: string;
          mood: number;
        };
        Update: Partial<Database["public"]["Tables"]["mood_logs"]["Insert"]>;
        Relationships: [];
      };
      weekly_reviews: {
        Row: {
          id: string;
          user_id: string;
          week_of: string;
          content: string;
          source: ReviewSource;
          generated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          week_of: string;
          content: string;
          source?: ReviewSource;
          generated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["weekly_reviews"]["Insert"]>;
        Relationships: [];
      };
      forgiveness_tokens: {
        Row: {
          user_id: string;
          month: string;
          used: number;
        };
        Insert: {
          user_id: string;
          month: string;
          used?: number;
        };
        Update: Partial<
          Database["public"]["Tables"]["forgiveness_tokens"]["Insert"]
        >;
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: string;
          user_id: string;
          token: string;
          platform: Platform;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token: string;
          platform: Platform;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_tokens"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
