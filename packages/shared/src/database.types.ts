export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_private: {
        Row: {
          account_id: string
          contact_email: string | null
          created_at: string
          id: string
          phone_e164: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          contact_email?: string | null
          created_at?: string
          id?: string
          phone_e164?: string | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          contact_email?: string | null
          created_at?: string
          id?: string
          phone_e164?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_private_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      accounts: {
        Row: {
          auth_user_id: string
          avatar_path: string | null
          created_at: string
          deleted_at: string | null
          display_name: string
          id: string
          state: Database["public"]["Enums"]["profile_state"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id: string
          avatar_path?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name: string
          id?: string
          state?: Database["public"]["Enums"]["profile_state"]
          updated_at?: string
        }
        Update: {
          auth_user_id?: string
          avatar_path?: string | null
          created_at?: string
          deleted_at?: string | null
          display_name?: string
          id?: string
          state?: Database["public"]["Enums"]["profile_state"]
          updated_at?: string
        }
        Relationships: []
      }
      addresses: {
        Row: {
          area_id: string
          created_at: string
          deleted_at: string | null
          id: string
          label: string
          landmark: string | null
          line: string
          owner_id: string
          point: unknown
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          label: string
          landmark?: string | null
          line: string
          owner_id: string
          point?: unknown
          updated_at?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          label?: string
          landmark?: string | null
          line?: string
          owner_id?: string
          point?: unknown
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "addresses_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "addresses_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      app_config: {
        Row: {
          created_at: string
          id: string
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "app_config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "app_config_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      areas: {
        Row: {
          blurb: string | null
          centroid: unknown
          city_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blurb?: string | null
          centroid: unknown
          city_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          blurb?: string | null
          centroid?: unknown
          city_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "areas_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: Database["public"]["Enums"]["staff_role"] | null
          after_row: Json | null
          before_row: Json | null
          created_at: string
          id: string
          reason: string
          record_id: string
          table_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["staff_role"] | null
          after_row?: Json | null
          before_row?: Json | null
          created_at?: string
          id?: string
          reason: string
          record_id: string
          table_name: string
          updated_at?: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: Database["public"]["Enums"]["staff_role"] | null
          after_row?: Json | null
          before_row?: Json | null
          created_at?: string
          id?: string
          reason?: string
          record_id?: string
          table_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      blocked_users: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          deleted_at: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          updated_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocked_users_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_users_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_users_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocked_users_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          centroid: unknown
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          state: string
          state_code: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          centroid: unknown
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          state: string
          state_code: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          centroid?: unknown
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          state?: string
          state_code?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      devices: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          installation_id: string
          last_seen_at: string
          owner_id: string
          platform: string
          push_subscription: Json | null
          trusted_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          installation_id: string
          last_seen_at?: string
          owner_id: string
          platform: string
          push_subscription?: Json | null
          trusted_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          installation_id?: string
          last_seen_at?: string
          owner_id?: string
          platform?: string
          push_subscription?: Json | null
          trusted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "devices_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "devices_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_flags: {
        Row: {
          city_id: string | null
          created_at: string
          description: string
          enabled: boolean
          id: string
          is_public: boolean
          key: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          city_id?: string | null
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          is_public?: boolean
          key: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          city_id?: string | null
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          is_public?: boolean
          key?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "feature_flags_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feature_flags_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feature_flags_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_private: {
        Row: {
          created_at: string
          date_of_birth: string | null
          email: string | null
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_private_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          area_id: string | null
          avatar_path: string | null
          city_id: string | null
          created_at: string
          deleted_at: string | null
          first_name: string
          id: string
          last_name: string
          phone_verified_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          avatar_path?: string | null
          city_id?: string | null
          created_at?: string
          deleted_at?: string | null
          first_name: string
          id: string
          last_name?: string
          phone_verified_at?: string | null
          updated_at?: string
        }
        Update: {
          area_id?: string | null
          avatar_path?: string | null
          city_id?: string | null
          created_at?: string
          deleted_at?: string | null
          first_name?: string
          id?: string
          last_name?: string
          phone_verified_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_area_city_fk"
            columns: ["area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_memberships: {
        Row: {
          account_id: string
          city: string | null
          created_at: string
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          city?: string | null
          created_at?: string
          id?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Update: {
          account_id?: string
          city?: string | null
          created_at?: string
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_memberships_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_roles: {
        Row: {
          city_id: string | null
          created_at: string
          granted_by: string | null
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city_id?: string | null
          created_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          city_id?: string | null
          created_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["staff_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_roles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          paused_at: string | null
          role: Database["public"]["Enums"]["marketplace_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          paused_at?: string | null
          role: Database["public"]["Enums"]["marketplace_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          paused_at?: string | null
          role?: Database["public"]["Enums"]["marketplace_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      public_profiles: {
        Row: {
          area_id: string | null
          avatar_path: string | null
          city_id: string | null
          first_name: string | null
          id: string | null
          last_initial: string | null
        }
        ComputedFields: never
        Insert: {
          area_id?: string | null
          avatar_path?: string | null
          city_id?: string | null
          first_name?: string | null
          id?: string | null
          last_initial?: never
        }
        Update: {
          area_id?: string | null
          avatar_path?: string | null
          city_id?: string | null
          first_name?: string | null
          id?: string | null
          last_initial?: never
        }
        Relationships: [
          {
            foreignKeyName: "profiles_area_city_fk"
            columns: ["area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      add_marketplace_role: {
        Args: { p_role: Database["public"]["Enums"]["marketplace_role"] }
        Returns: string
      }
      grant_staff_role: {
        Args: {
          p_city_id: string
          p_reason: string
          p_role: Database["public"]["Enums"]["staff_role"]
          p_user_id: string
        }
        Returns: string
      }
      log_audit: {
        Args: {
          p_action: string
          p_after: Json
          p_before: Json
          p_reason: string
          p_record_id: string
          p_table: string
        }
        Returns: string
      }
      pause_role: {
        Args: { p_role: Database["public"]["Enums"]["marketplace_role"] }
        Returns: string
      }
      save_app_config: {
        Args: {
          p_is_public: boolean
          p_key: string
          p_reason: string
          p_value: Json
        }
        Returns: string
      }
      save_area: {
        Args: {
          p_blurb: string
          p_city_id: string
          p_id: string
          p_is_active: boolean
          p_lat: number
          p_lon: number
          p_name: string
          p_reason: string
          p_slug: string
          p_sort_order: number
        }
        Returns: string
      }
      save_city: {
        Args: {
          p_id: string
          p_is_active: boolean
          p_lat: number
          p_lon: number
          p_name: string
          p_reason: string
          p_slug: string
          p_sort_order: number
          p_state: string
          p_state_code: string
        }
        Returns: string
      }
      save_feature_flag: {
        Args: {
          p_city_id: string
          p_description: string
          p_enabled: boolean
          p_is_public: boolean
          p_key: string
          p_reason: string
        }
        Returns: string
      }
    }
    Enums: {
      marketplace_role:
        | "customer"
        | "professional"
        | "vendor"
        | "seller"
        | "rental_owner"
        | "space_owner"
        | "business_owner"
        | "agent"
      profile_state: "pending" | "active" | "suspended" | "deleted"
      staff_role:
        | "support"
        | "verification"
        | "moderator"
        | "finance"
        | "resolution"
        | "city_manager"
        | "admin"
        | "super_admin"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      marketplace_role: [
        "customer",
        "professional",
        "vendor",
        "seller",
        "rental_owner",
        "space_owner",
        "business_owner",
        "agent",
      ],
      profile_state: ["pending", "active", "suspended", "deleted"],
      staff_role: [
        "support",
        "verification",
        "moderator",
        "finance",
        "resolution",
        "city_manager",
        "admin",
        "super_admin",
      ],
    },
  },
} as const
