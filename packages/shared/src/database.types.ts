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
      appeals: {
        Row: {
          appellant_id: string
          body: string
          created_at: string
          decided_at: string | null
          decision_reason: string | null
          dispute_id: string
          id: string
          original_officer_id: string
          reviewer_id: string | null
          status: Database["public"]["Enums"]["appeal_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          appellant_id: string
          body: string
          created_at?: string
          decided_at?: string | null
          decision_reason?: string | null
          dispute_id: string
          id?: string
          original_officer_id: string
          reviewer_id?: string | null
          status?: Database["public"]["Enums"]["appeal_status"]
          updated_at?: string
        }
        Update: {
          appellant_id?: string
          body?: string
          created_at?: string
          decided_at?: string | null
          decision_reason?: string | null
          dispute_id?: string
          id?: string
          original_officer_id?: string
          reviewer_id?: string | null
          status?: Database["public"]["Enums"]["appeal_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appeals_appellant_id_fkey"
            columns: ["appellant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_appellant_id_fkey"
            columns: ["appellant_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: true
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_original_officer_id_fkey"
            columns: ["original_officer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_original_officer_id_fkey"
            columns: ["original_officer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appeals_reviewer_id_fkey"
            columns: ["reviewer_id"]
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
      availability_exceptions: {
        Row: {
          available: boolean
          created_at: string
          deleted_at: string | null
          id: string
          note: string | null
          professional_id: string
          slot: unknown
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available: boolean
          created_at?: string
          deleted_at?: string | null
          id?: string
          note?: string | null
          professional_id: string
          slot: unknown
          updated_at?: string
        }
        Update: {
          available?: boolean
          created_at?: string
          deleted_at?: string | null
          id?: string
          note?: string | null
          professional_id?: string
          slot?: unknown
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "availability_exceptions_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      availability_rules: {
        Row: {
          created_at: string
          deleted_at: string | null
          end_local: string
          id: string
          professional_id: string
          start_local: string
          timezone: string
          updated_at: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          end_local: string
          id?: string
          professional_id: string
          start_local: string
          timezone?: string
          updated_at?: string
          weekday: number
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          end_local?: string
          id?: string
          professional_id?: string
          start_local?: string
          timezone?: string
          updated_at?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "availability_rules_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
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
      booking_events: {
        Row: {
          actor_id: string | null
          booking_id: string
          created_at: string
          from_status: Database["public"]["Enums"]["booking_status"] | null
          id: string
          metadata: NonNullable<Json>
          reason: string | null
          to_status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          booking_id: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          to_status: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          actor_id?: string | null
          booking_id?: string
          created_at?: string
          from_status?: Database["public"]["Enums"]["booking_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          to_status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "booking_events_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["service_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["booking_status"]
          id: string
          to_status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["service_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["booking_status"]
          id?: string
          to_status: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["service_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["booking_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          accept_idempotency_key: string
          address_id: string
          amount_kobo: number
          closed_at: string | null
          created_at: string
          customer_id: string
          deleted_at: string | null
          deposit_kobo: number
          id: string
          payment_mode: Database["public"]["Enums"]["booking_payment_mode"]
          payment_state: Database["public"]["Enums"]["booking_payment_state"]
          professional_id: string
          quotation_id: string
          quote_snapshot: NonNullable<Json>
          request_id: string
          scheduled_window: unknown
          settlement_hold: boolean
          settlement_hold_dispute_id: string | null
          status: Database["public"]["Enums"]["booking_status"]
          updated_at: string
          work_completed_at: string | null
        }
        ComputedFields: never
        Insert: {
          accept_idempotency_key: string
          address_id: string
          amount_kobo: number
          closed_at?: string | null
          created_at?: string
          customer_id: string
          deleted_at?: string | null
          deposit_kobo: number
          id?: string
          payment_mode: Database["public"]["Enums"]["booking_payment_mode"]
          payment_state?: Database["public"]["Enums"]["booking_payment_state"]
          professional_id: string
          quotation_id: string
          quote_snapshot: NonNullable<Json>
          request_id: string
          scheduled_window: unknown
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
          work_completed_at?: string | null
        }
        Update: {
          accept_idempotency_key?: string
          address_id?: string
          amount_kobo?: number
          closed_at?: string | null
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          deposit_kobo?: number
          id?: string
          payment_mode?: Database["public"]["Enums"]["booking_payment_mode"]
          payment_state?: Database["public"]["Enums"]["booking_payment_state"]
          professional_id?: string
          quotation_id?: string
          quote_snapshot?: NonNullable<Json>
          request_id?: string
          scheduled_window?: unknown
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          updated_at?: string
          work_completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: true
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_settlement_hold_dispute_id_fkey"
            columns: ["settlement_hold_dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
        ]
      }
      calls: {
        Row: {
          caller_id: string
          context_id: string
          context_type: Database["public"]["Enums"]["conversation_context"]
          conversation_id: string
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          receiver_id: string
          started_at: string | null
          status: Database["public"]["Enums"]["call_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caller_id: string
          context_id: string
          context_type: Database["public"]["Enums"]["conversation_context"]
          conversation_id: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          receiver_id: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["call_status"]
          updated_at?: string
        }
        Update: {
          caller_id?: string
          context_id?: string
          context_type?: Database["public"]["Enums"]["conversation_context"]
          conversation_id?: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          receiver_id?: string
          started_at?: string | null
          status?: Database["public"]["Enums"]["call_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "calls_caller_id_fkey"
            columns: ["caller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_caller_id_fkey"
            columns: ["caller_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "calls_receiver_id_fkey"
            columns: ["receiver_id"]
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
      communication_preferences: {
        Row: {
          allow_calls: boolean
          allow_phone_reveal: boolean
          created_at: string
          id: string
          read_receipts: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allow_calls?: boolean
          allow_phone_reveal?: boolean
          created_at?: string
          id?: string
          read_receipts?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_calls?: boolean
          allow_phone_reveal?: boolean
          created_at?: string
          id?: string
          read_receipts?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          last_read_at: string | null
          left_at: string | null
          muted: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          last_read_at?: string | null
          left_at?: string | null
          muted?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          last_read_at?: string | null
          left_at?: string | null
          muted?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          booking_id: string | null
          context_id: string
          context_type: Database["public"]["Enums"]["conversation_context"]
          created_at: string
          created_by: string
          id: string
          last_message_at: string | null
          order_id: string | null
          pair_high: string
          pair_low: string
          rental_booking_id: string | null
          request_id: string | null
          space_booking_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          booking_id?: string | null
          context_id: string
          context_type: Database["public"]["Enums"]["conversation_context"]
          created_at?: string
          created_by: string
          id?: string
          last_message_at?: string | null
          order_id?: string | null
          pair_high: string
          pair_low: string
          rental_booking_id?: string | null
          request_id?: string | null
          space_booking_id?: string | null
          updated_at?: string
        }
        Update: {
          booking_id?: string | null
          context_id?: string
          context_type?: Database["public"]["Enums"]["conversation_context"]
          created_at?: string
          created_by?: string
          id?: string
          last_message_at?: string | null
          order_id?: string | null
          pair_high?: string
          pair_low?: string
          rental_booking_id?: string | null
          request_id?: string | null
          space_booking_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_pair_high_fkey"
            columns: ["pair_high"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_pair_high_fkey"
            columns: ["pair_high"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_pair_low_fkey"
            columns: ["pair_low"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_pair_low_fkey"
            columns: ["pair_low"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: false
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: false
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      deposit_claim_lines: {
        Row: {
          amount_kobo: number
          claim_id: string
          created_at: string
          id: string
          label: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          claim_id: string
          created_at?: string
          id?: string
          label: string
          sort_order: number
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          claim_id?: string
          created_at?: string
          id?: string
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_claim_lines_claim_id_fkey"
            columns: ["claim_id"]
            isOneToOne: false
            referencedRelation: "deposit_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      deposit_claims: {
        Row: {
          claimed_kobo: number
          created_at: string
          customer_id: string
          decided_at: string | null
          id: string
          note: string
          owner_id: string
          rental_booking_id: string | null
          respond_by: string
          space_booking_id: string | null
          status: Database["public"]["Enums"]["deposit_claim_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          claimed_kobo: number
          created_at?: string
          customer_id: string
          decided_at?: string | null
          id?: string
          note: string
          owner_id: string
          rental_booking_id?: string | null
          respond_by: string
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["deposit_claim_status"]
          updated_at?: string
        }
        Update: {
          claimed_kobo?: number
          created_at?: string
          customer_id?: string
          decided_at?: string | null
          id?: string
          note?: string
          owner_id?: string
          rental_booking_id?: string | null
          respond_by?: string
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["deposit_claim_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "deposit_claims_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposit_claims_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposit_claims_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposit_claims_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposit_claims_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: true
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deposit_claims_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: true
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      device_fingerprints: {
        Row: {
          account_id: string
          created_at: string
          fingerprint_hash: string
          first_seen_at: string
          id: string
          last_seen_at: string
          seen_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          created_at?: string
          fingerprint_hash: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          seen_count?: number
          updated_at?: string
        }
        Update: {
          account_id?: string
          created_at?: string
          fingerprint_hash?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          seen_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "device_fingerprints_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "device_fingerprints_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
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
      dispute_decisions: {
        Row: {
          created_at: string
          dispute_id: string
          id: string
          integrity_points: number
          is_appeal_decision: boolean
          officer_id: string
          outcome: Database["public"]["Enums"]["dispute_outcome"]
          reason: string
          refund_amount_kobo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dispute_id: string
          id?: string
          integrity_points?: number
          is_appeal_decision?: boolean
          officer_id: string
          outcome: Database["public"]["Enums"]["dispute_outcome"]
          reason: string
          refund_amount_kobo?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          dispute_id?: string
          id?: string
          integrity_points?: number
          is_appeal_decision?: boolean
          officer_id?: string
          outcome?: Database["public"]["Enums"]["dispute_outcome"]
          reason?: string
          refund_amount_kobo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispute_decisions_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_decisions_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_decisions_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dispute_events: {
        Row: {
          actor_id: string | null
          created_at: string
          dispute_id: string
          from_status: Database["public"]["Enums"]["dispute_status"] | null
          id: string
          reason: string | null
          to_status: Database["public"]["Enums"]["dispute_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          dispute_id: string
          from_status?: Database["public"]["Enums"]["dispute_status"] | null
          id?: string
          reason?: string | null
          to_status: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          dispute_id?: string
          from_status?: Database["public"]["Enums"]["dispute_status"] | null
          id?: string
          reason?: string | null
          to_status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispute_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_events_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
        ]
      }
      dispute_evidence: {
        Row: {
          created_at: string
          dispute_id: string
          id: string
          kind: Database["public"]["Enums"]["evidence_kind"]
          mime_type: string
          note: string | null
          size_bytes: number
          storage_path: string
          updated_at: string
          uploader_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          dispute_id: string
          id?: string
          kind: Database["public"]["Enums"]["evidence_kind"]
          mime_type: string
          note?: string | null
          size_bytes: number
          storage_path: string
          updated_at?: string
          uploader_id: string
        }
        Update: {
          created_at?: string
          dispute_id?: string
          id?: string
          kind?: Database["public"]["Enums"]["evidence_kind"]
          mime_type?: string
          note?: string | null
          size_bytes?: number
          storage_path?: string
          updated_at?: string
          uploader_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispute_evidence_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_evidence_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_evidence_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dispute_responses: {
        Row: {
          author_id: string
          body: string
          created_at: string
          dispute_id: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          dispute_id: string
          id?: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          dispute_id?: string
          id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispute_responses_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_responses_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispute_responses_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
        ]
      }
      dispute_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["dispute_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["dispute_status"]
          id: string
          to_status: Database["public"]["Enums"]["dispute_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["dispute_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["dispute_status"]
          id?: string
          to_status: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["dispute_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["dispute_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["dispute_status"]
          updated_at?: string
        }
        Relationships: []
      }
      disputes: {
        Row: {
          assigned_to: string | null
          booking_id: string | null
          claimant_id: string
          closed_at: string | null
          created_at: string
          decided_at: string | null
          decision_due_at: string
          description: string
          desired_outcome: Database["public"]["Enums"]["dispute_desired_outcome"]
          id: string
          issue: Database["public"]["Enums"]["dispute_issue"]
          open_idempotency_key: string
          order_id: string | null
          reference: string
          rental_booking_id: string | null
          respondent_id: string
          response_due_at: string
          space_booking_id: string | null
          status: Database["public"]["Enums"]["dispute_status"]
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          booking_id?: string | null
          claimant_id: string
          closed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decision_due_at: string
          description: string
          desired_outcome: Database["public"]["Enums"]["dispute_desired_outcome"]
          id?: string
          issue: Database["public"]["Enums"]["dispute_issue"]
          open_idempotency_key: string
          order_id?: string | null
          reference: string
          rental_booking_id?: string | null
          respondent_id: string
          response_due_at: string
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          booking_id?: string | null
          claimant_id?: string
          closed_at?: string | null
          created_at?: string
          decided_at?: string | null
          decision_due_at?: string
          description?: string
          desired_outcome?: Database["public"]["Enums"]["dispute_desired_outcome"]
          id?: string
          issue?: Database["public"]["Enums"]["dispute_issue"]
          open_idempotency_key?: string
          order_id?: string | null
          reference?: string
          rental_booking_id?: string | null
          respondent_id?: string
          response_due_at?: string
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["dispute_status"]
          transaction_kind?: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_claimant_id_fkey"
            columns: ["claimant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_claimant_id_fkey"
            columns: ["claimant_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: true
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_respondent_id_fkey"
            columns: ["respondent_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_respondent_id_fkey"
            columns: ["respondent_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: true
            referencedRelation: "space_bookings"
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
      fraud_flags: {
        Row: {
          created_at: string
          id: string
          reason: string
          related_entity_id: string | null
          related_entity_type: string | null
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          rule_code: string
          severity: Database["public"]["Enums"]["fraud_flag_severity"]
          status: Database["public"]["Enums"]["fraud_flag_status"]
          subject_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rule_code: string
          severity: Database["public"]["Enums"]["fraud_flag_severity"]
          status?: Database["public"]["Enums"]["fraud_flag_status"]
          subject_user_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          related_entity_id?: string | null
          related_entity_type?: string | null
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          rule_code?: string
          severity?: Database["public"]["Enums"]["fraud_flag_severity"]
          status?: Database["public"]["Enums"]["fraud_flag_status"]
          subject_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fraud_flags_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_flags_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_flags_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fraud_flags_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      handover_evidence: {
        Row: {
          created_at: string
          id: string
          mime_type: string
          note: string | null
          phase: Database["public"]["Enums"]["evidence_phase"]
          rental_booking_id: string | null
          size_bytes: number
          space_booking_id: string | null
          storage_path: string
          updated_at: string
          uploader_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mime_type: string
          note?: string | null
          phase: Database["public"]["Enums"]["evidence_phase"]
          rental_booking_id?: string | null
          size_bytes: number
          space_booking_id?: string | null
          storage_path: string
          updated_at?: string
          uploader_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mime_type?: string
          note?: string | null
          phase?: Database["public"]["Enums"]["evidence_phase"]
          rental_booking_id?: string | null
          size_bytes?: number
          space_booking_id?: string | null
          storage_path?: string
          updated_at?: string
          uploader_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "handover_evidence_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: false
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "handover_evidence_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: false
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "handover_evidence_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "handover_evidence_uploader_id_fkey"
            columns: ["uploader_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      help_articles: {
        Row: {
          body: string
          category: Database["public"]["Enums"]["support_category"]
          created_at: string
          id: string
          is_published: boolean
          published_at: string | null
          search_vector: unknown
          slug: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          category: Database["public"]["Enums"]["support_category"]
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          search_vector?: never
          slug: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          category?: Database["public"]["Enums"]["support_category"]
          created_at?: string
          id?: string
          is_published?: boolean
          published_at?: string | null
          search_vector?: never
          slug?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "help_articles_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "help_articles_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      integrity_events: {
        Row: {
          created_at: string
          created_by: string | null
          event_type: Database["public"]["Enums"]["integrity_event_type"]
          id: string
          points: number
          reason: string
          related_entity_id: string
          related_entity_type: string
          score_version: number
          subject_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          event_type: Database["public"]["Enums"]["integrity_event_type"]
          id?: string
          points?: number
          reason: string
          related_entity_id: string
          related_entity_type: string
          score_version?: number
          subject_user_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          event_type?: Database["public"]["Enums"]["integrity_event_type"]
          id?: string
          points?: number
          reason?: string
          related_entity_id?: string
          related_entity_type?: string
          score_version?: number
          subject_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrity_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrity_events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrity_events_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrity_events_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      integrity_scores: {
        Row: {
          calculated_at: string
          completed_transactions: number
          components: NonNullable<Json>
          created_at: string
          id: string
          is_new_provider: boolean
          score: number | null
          score_version: number
          subject_user_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          completed_transactions?: number
          components?: NonNullable<Json>
          created_at?: string
          id?: string
          is_new_provider: boolean
          score?: number | null
          score_version: number
          subject_user_id: string
          updated_at?: string
        }
        Update: {
          calculated_at?: string
          completed_transactions?: number
          components?: NonNullable<Json>
          created_at?: string
          id?: string
          is_new_provider?: boolean
          score?: number | null
          score_version?: number
          subject_user_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrity_scores_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrity_scores_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory: {
        Row: {
          available_qty: number
          created_at: string
          id: string
          product_id: string
          reserved_qty: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_qty?: number
          created_at?: string
          id?: string
          product_id: string
          reserved_qty?: number
          updated_at?: string
        }
        Update: {
          available_qty?: number
          created_at?: string
          id?: string
          product_id?: string
          reserved_qty?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      message_attachments: {
        Row: {
          conversation_id: string
          created_at: string
          duration_seconds: number | null
          id: string
          message_id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          message_id: string
          mime_type: string
          size_bytes: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          message_id?: string
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_attachments_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_deleted_content: {
        Row: {
          body: string | null
          conversation_id: string
          created_at: string
          deleted_by: string
          id: string
          message_id: string
          metadata: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          conversation_id: string
          created_at?: string
          deleted_by: string
          id?: string
          message_id: string
          metadata: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          body?: string | null
          conversation_id?: string
          created_at?: string
          deleted_by?: string
          id?: string
          message_id?: string
          metadata?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_deleted_content_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_deleted_content_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_deleted_content_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_deleted_content_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: true
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reads: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          message_id: string
          read_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          message_id: string
          read_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          message_id?: string
          read_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reads_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reads_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reports: {
        Row: {
          conversation_id: string
          created_at: string
          details: string | null
          id: string
          message_id: string
          reason: Database["public"]["Enums"]["message_report_reason"]
          reporter_id: string
          status: Database["public"]["Enums"]["message_report_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          details?: string | null
          id?: string
          message_id: string
          reason: Database["public"]["Enums"]["message_report_reason"]
          reporter_id: string
          status?: Database["public"]["Enums"]["message_report_status"]
          updated_at?: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          details?: string | null
          id?: string
          message_id?: string
          reason?: Database["public"]["Enums"]["message_report_reason"]
          reporter_id?: string
          status?: Database["public"]["Enums"]["message_report_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reports_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string | null
          client_id: string | null
          conversation_id: string
          created_at: string
          deleted_for_everyone_at: string | null
          id: string
          kind: Database["public"]["Enums"]["message_kind"]
          metadata: NonNullable<Json>
          sender_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          client_id?: string | null
          conversation_id: string
          created_at?: string
          deleted_for_everyone_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["message_kind"]
          metadata?: NonNullable<Json>
          sender_id?: string | null
          updated_at?: string
        }
        Update: {
          body?: string | null
          client_id?: string | null
          conversation_id?: string
          created_at?: string
          deleted_for_everyone_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["message_kind"]
          metadata?: NonNullable<Json>
          sender_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_actions: {
        Row: {
          action: Database["public"]["Enums"]["moderation_action_type"]
          actor_id: string
          after_row: Json | null
          before_row: Json | null
          created_at: string
          id: string
          reason: string
          report_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: Database["public"]["Enums"]["moderation_action_type"]
          actor_id: string
          after_row?: Json | null
          before_row?: Json | null
          created_at?: string
          id?: string
          reason: string
          report_id: string
          updated_at?: string
        }
        Update: {
          action?: Database["public"]["Enums"]["moderation_action_type"]
          actor_id?: string
          after_row?: Json | null
          before_row?: Json | null
          created_at?: string
          id?: string
          reason?: string
          report_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "moderation_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_reports: {
        Row: {
          city_id: string | null
          created_at: string
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["moderation_reason"]
          reporter_id: string | null
          status: Database["public"]["Enums"]["moderation_report_status"]
          subject_id: string
          subject_type: Database["public"]["Enums"]["moderation_subject"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          city_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["moderation_reason"]
          reporter_id?: string | null
          status?: Database["public"]["Enums"]["moderation_report_status"]
          subject_id: string
          subject_type: Database["public"]["Enums"]["moderation_subject"]
          updated_at?: string
        }
        Update: {
          city_id?: string | null
          created_at?: string
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["moderation_reason"]
          reporter_id?: string | null
          status?: Database["public"]["Enums"]["moderation_report_status"]
          subject_id?: string
          subject_type?: Database["public"]["Enums"]["moderation_subject"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "moderation_reports_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          actor: Database["public"]["Enums"]["trade_actor"]
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: string
          metadata: NonNullable<Json>
          order_id: string
          reason: string | null
          to_status: Database["public"]["Enums"]["order_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["trade_actor"]
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          order_id: string
          reason?: string | null
          to_status: Database["public"]["Enums"]["order_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["trade_actor"]
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          order_id?: string
          reason?: string | null
          to_status?: Database["public"]["Enums"]["order_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total_kobo: number | null
          name_snapshot: string
          order_id: string
          product_id: string | null
          quantity: number
          unit_price_kobo: number
          updated_at: string
          used_item_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total_kobo?: never
          name_snapshot: string
          order_id: string
          product_id?: string | null
          quantity: number
          unit_price_kobo: number
          updated_at?: string
          used_item_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          line_total_kobo?: never
          name_snapshot?: string
          order_id?: string
          product_id?: string | null
          quantity?: number
          unit_price_kobo?: number
          updated_at?: string
          used_item_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_used_item_id_fkey"
            columns: ["used_item_id"]
            isOneToOne: false
            referencedRelation: "used_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["trade_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["order_status"]
          id: string
          to_status: Database["public"]["Enums"]["order_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["trade_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["order_status"]
          id?: string
          to_status: Database["public"]["Enums"]["order_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["trade_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["order_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          address_id: string | null
          buyer_id: string
          closed_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          delivery_fee_kobo: number
          delivery_note: string | null
          fulfilment: Database["public"]["Enums"]["fulfilment_mode"]
          id: string
          idempotency_key: string
          input_hash: string
          pay_by: string
          reference: string
          seller_id: string
          service_fee_kobo: number
          settlement_hold: boolean
          settlement_hold_dispute_id: string | null
          status: Database["public"]["Enums"]["order_status"]
          store_id: string | null
          subtotal_kobo: number
          total_kobo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_id?: string | null
          buyer_id: string
          closed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_fee_kobo?: number
          delivery_note?: string | null
          fulfilment: Database["public"]["Enums"]["fulfilment_mode"]
          id?: string
          idempotency_key: string
          input_hash: string
          pay_by: string
          reference: string
          seller_id: string
          service_fee_kobo?: number
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          store_id?: string | null
          subtotal_kobo: number
          total_kobo: number
          updated_at?: string
        }
        Update: {
          address_id?: string | null
          buyer_id?: string
          closed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_at?: string | null
          delivery_fee_kobo?: number
          delivery_note?: string | null
          fulfilment?: Database["public"]["Enums"]["fulfilment_mode"]
          id?: string
          idempotency_key?: string
          input_hash?: string
          pay_by?: string
          reference?: string
          seller_id?: string
          service_fee_kobo?: number
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          store_id?: string | null
          subtotal_kobo?: number
          total_kobo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_settlement_hold_dispute_id_fkey"
            columns: ["settlement_hold_dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          amount_kobo: number
          created_at: string
          from_status: Database["public"]["Enums"]["payment_status"] | null
          id: string
          payment_id: string
          provider_event_id: string | null
          reason: string | null
          to_status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          created_at?: string
          from_status?: Database["public"]["Enums"]["payment_status"] | null
          id?: string
          payment_id: string
          provider_event_id?: string | null
          reason?: string | null
          to_status: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          created_at?: string
          from_status?: Database["public"]["Enums"]["payment_status"] | null
          id?: string
          payment_id?: string
          provider_event_id?: string | null
          reason?: string | null
          to_status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transitions: {
        Row: {
          created_at: string
          from_status: Database["public"]["Enums"]["payment_status"]
          id: string
          to_status: Database["public"]["Enums"]["payment_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_status: Database["public"]["Enums"]["payment_status"]
          id?: string
          to_status: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          from_status?: Database["public"]["Enums"]["payment_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount_kobo: number
          booking_id: string | null
          card_last4: string | null
          card_signature: string | null
          channel: string | null
          created_at: string
          currency: string
          failure_reason: string | null
          id: string
          idempotency_key: string
          order_id: string | null
          paid_at: string | null
          payer_id: string
          provider_reference: string | null
          purpose: Database["public"]["Enums"]["payment_purpose"]
          reference: string
          refunded_kobo: number
          rental_booking_id: string | null
          space_booking_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          booking_id?: string | null
          card_last4?: string | null
          card_signature?: string | null
          channel?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          idempotency_key: string
          order_id?: string | null
          paid_at?: string | null
          payer_id: string
          provider_reference?: string | null
          purpose?: Database["public"]["Enums"]["payment_purpose"]
          reference: string
          refunded_kobo?: number
          rental_booking_id?: string | null
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          booking_id?: string | null
          card_last4?: string | null
          card_signature?: string | null
          channel?: string | null
          created_at?: string
          currency?: string
          failure_reason?: string | null
          id?: string
          idempotency_key?: string
          order_id?: string | null
          paid_at?: string | null
          payer_id?: string
          provider_reference?: string | null
          purpose?: Database["public"]["Enums"]["payment_purpose"]
          reference?: string
          refunded_kobo?: number
          rental_booking_id?: string | null
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          transaction_kind?: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_payer_id_fkey"
            columns: ["payer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: false
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: false
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_accounts: {
        Row: {
          account_last4: string
          account_name: string
          active: boolean
          bank_code: string
          created_at: string
          hold_until: string | null
          id: string
          owner_id: string
          recipient_code: string
          updated_at: string
          verified_at: string
        }
        ComputedFields: never
        Insert: {
          account_last4: string
          account_name: string
          active?: boolean
          bank_code: string
          created_at?: string
          hold_until?: string | null
          id?: string
          owner_id: string
          recipient_code: string
          updated_at?: string
          verified_at: string
        }
        Update: {
          account_last4?: string
          account_name?: string
          active?: boolean
          bank_code?: string
          created_at?: string
          hold_until?: string | null
          id?: string
          owner_id?: string
          recipient_code?: string
          updated_at?: string
          verified_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payout_accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payout_accounts_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      portfolio_items: {
        Row: {
          caption: string
          created_at: string
          deleted_at: string | null
          id: string
          professional_id: string
          sort_order: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          professional_id: string
          sort_order?: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          caption?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          professional_id?: string
          sort_order?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "portfolio_items_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          compare_at_price_kobo: number | null
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          is_demo: boolean
          name: string
          price_kobo: number
          slug: string
          status: Database["public"]["Enums"]["listing_status"]
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          compare_at_price_kobo?: number | null
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          name: string
          price_kobo: number
          slug: string
          status?: Database["public"]["Enums"]["listing_status"]
          store_id: string
          updated_at?: string
        }
        Update: {
          compare_at_price_kobo?: number | null
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          name?: string
          price_kobo?: number
          slug?: string
          status?: Database["public"]["Enums"]["listing_status"]
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_categories: {
        Row: {
          category_id: string
          created_at: string
          deleted_at: string | null
          id: string
          is_primary: boolean
          professional_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_primary?: boolean
          professional_id: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_primary?: boolean
          professional_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_categories_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_private: {
        Row: {
          base_point: unknown
          created_at: string
          id: string
          phone: string | null
          professional_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_point?: unknown
          created_at?: string
          id?: string
          phone?: string | null
          professional_id: string
          updated_at?: string
        }
        Update: {
          base_point?: unknown
          created_at?: string
          id?: string
          phone?: string | null
          professional_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_private_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: true
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_profiles: {
        Row: {
          base_area_id: string
          bio: string
          cancellation_rate: number
          city_id: string
          completed_jobs: number
          created_at: string
          deleted_at: string | null
          display_name: string
          home_service: boolean
          id: string
          integrity_score: number
          median_response_minutes: number | null
          owner_id: string
          plan: Database["public"]["Enums"]["professional_plan"]
          pricing_type: Database["public"]["Enums"]["service_pricing_type"]
          rating_avg: number
          rating_count: number
          repeat_customer_rate: number
          response_rate: number
          search_vector: unknown
          service_radius_km: number
          slug: string
          starting_price_kobo: number
          status: Database["public"]["Enums"]["professional_status"]
          updated_at: string
          workshop_public_address: string | null
          years_experience: number
        }
        ComputedFields: never
        Insert: {
          base_area_id: string
          bio?: string
          cancellation_rate?: number
          city_id: string
          completed_jobs?: number
          created_at?: string
          deleted_at?: string | null
          display_name: string
          home_service?: boolean
          id?: string
          integrity_score?: number
          median_response_minutes?: number | null
          owner_id: string
          plan?: Database["public"]["Enums"]["professional_plan"]
          pricing_type?: Database["public"]["Enums"]["service_pricing_type"]
          rating_avg?: number
          rating_count?: number
          repeat_customer_rate?: number
          response_rate?: number
          search_vector?: never
          service_radius_km?: number
          slug: string
          starting_price_kobo?: number
          status?: Database["public"]["Enums"]["professional_status"]
          updated_at?: string
          workshop_public_address?: string | null
          years_experience?: number
        }
        Update: {
          base_area_id?: string
          bio?: string
          cancellation_rate?: number
          city_id?: string
          completed_jobs?: number
          created_at?: string
          deleted_at?: string | null
          display_name?: string
          home_service?: boolean
          id?: string
          integrity_score?: number
          median_response_minutes?: number | null
          owner_id?: string
          plan?: Database["public"]["Enums"]["professional_plan"]
          pricing_type?: Database["public"]["Enums"]["service_pricing_type"]
          rating_avg?: number
          rating_count?: number
          repeat_customer_rate?: number
          response_rate?: number
          search_vector?: never
          service_radius_km?: number
          slug?: string
          starting_price_kobo?: number
          status?: Database["public"]["Enums"]["professional_status"]
          updated_at?: string
          workshop_public_address?: string | null
          years_experience?: number
        }
        Relationships: [
          {
            foreignKeyName: "professional_area_city_fk"
            columns: ["base_area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "professional_profiles_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_profiles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "professional_profiles_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      professional_services: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string
          duration_minutes: number | null
          id: string
          is_active: boolean
          name: string
          price_kobo: number
          pricing_type: Database["public"]["Enums"]["service_pricing_type"]
          professional_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          name: string
          price_kobo: number
          pricing_type: Database["public"]["Enums"]["service_pricing_type"]
          professional_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          duration_minutes?: number | null
          id?: string
          is_active?: boolean
          name?: string
          price_kobo?: number
          pricing_type?: Database["public"]["Enums"]["service_pricing_type"]
          professional_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "professional_services_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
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
      quotation_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["quotation_status"] | null
          id: string
          quotation_id: string
          reason: string | null
          to_status: Database["public"]["Enums"]["quotation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["quotation_status"] | null
          id?: string
          quotation_id: string
          reason?: string | null
          to_status: Database["public"]["Enums"]["quotation_status"]
          updated_at?: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["quotation_status"] | null
          id?: string
          quotation_id?: string
          reason?: string | null
          to_status?: Database["public"]["Enums"]["quotation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_events_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_items: {
        Row: {
          created_at: string
          id: string
          kind: string
          label: string
          line_total_kobo: number | null
          quantity: number
          quotation_id: string
          sort_order: number
          unit_price_kobo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          label: string
          line_total_kobo?: never
          quantity: number
          quotation_id: string
          sort_order?: number
          unit_price_kobo: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          label?: string
          line_total_kobo?: never
          quantity?: number
          quotation_id?: string
          sort_order?: number
          unit_price_kobo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quotation_items_quotation_id_fkey"
            columns: ["quotation_id"]
            isOneToOne: false
            referencedRelation: "quotations"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["service_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["quotation_status"]
          id: string
          to_status: Database["public"]["Enums"]["quotation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["service_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["quotation_status"]
          id?: string
          to_status: Database["public"]["Enums"]["quotation_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["service_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["quotation_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["quotation_status"]
          updated_at?: string
        }
        Relationships: []
      }
      quotations: {
        Row: {
          correction_days: number
          created_at: string
          deposit_kobo: number
          deposit_percent: number
          expires_at: string
          id: string
          idempotency_key: string
          input_hash: string
          materials_excluded: string
          materials_included: string
          message: string
          payment_mode: Database["public"]["Enums"]["booking_payment_mode"]
          professional_id: string
          proposed_window: unknown
          request_id: string
          status: Database["public"]["Enums"]["quotation_status"]
          total_kobo: number
          transport_fee_kobo: number
          updated_at: string
          visit_fee_kobo: number
        }
        ComputedFields: never
        Insert: {
          correction_days?: number
          created_at?: string
          deposit_kobo?: number
          deposit_percent?: number
          expires_at?: string
          id?: string
          idempotency_key: string
          input_hash: string
          materials_excluded?: string
          materials_included?: string
          message?: string
          payment_mode?: Database["public"]["Enums"]["booking_payment_mode"]
          professional_id: string
          proposed_window: unknown
          request_id: string
          status?: Database["public"]["Enums"]["quotation_status"]
          total_kobo?: number
          transport_fee_kobo?: number
          updated_at?: string
          visit_fee_kobo?: number
        }
        Update: {
          correction_days?: number
          created_at?: string
          deposit_kobo?: number
          deposit_percent?: number
          expires_at?: string
          id?: string
          idempotency_key?: string
          input_hash?: string
          materials_excluded?: string
          materials_included?: string
          message?: string
          payment_mode?: Database["public"]["Enums"]["booking_payment_mode"]
          professional_id?: string
          proposed_window?: unknown
          request_id?: string
          status?: Database["public"]["Enums"]["quotation_status"]
          total_kobo?: number
          transport_fee_kobo?: number
          updated_at?: string
          visit_fee_kobo?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotations_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      refund_requests: {
        Row: {
          amount_kobo: number
          booking_id: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          dispute_id: string
          id: string
          payment_id: string | null
          reason: string
          requested_by: string
          status: Database["public"]["Enums"]["refund_request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          booking_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          dispute_id: string
          id?: string
          payment_id?: string | null
          reason: string
          requested_by: string
          status?: Database["public"]["Enums"]["refund_request_status"]
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          booking_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          dispute_id?: string
          id?: string
          payment_id?: string | null
          reason?: string
          requested_by?: string
          status?: Database["public"]["Enums"]["refund_request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_requests_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_dispute_id_fkey"
            columns: ["dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refund_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount_kobo: number
          approved_by: string | null
          created_at: string
          decided_at: string | null
          failure_reason: string | null
          id: string
          idempotency_key: string
          payment_id: string
          provider_reference: string | null
          reason: string
          refund_request_id: string | null
          requested_by: string | null
          source: Database["public"]["Enums"]["refund_source"]
          status: Database["public"]["Enums"]["refund_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          approved_by?: string | null
          created_at?: string
          decided_at?: string | null
          failure_reason?: string | null
          id?: string
          idempotency_key: string
          payment_id: string
          provider_reference?: string | null
          reason: string
          refund_request_id?: string | null
          requested_by?: string | null
          source: Database["public"]["Enums"]["refund_source"]
          status?: Database["public"]["Enums"]["refund_status"]
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          approved_by?: string | null
          created_at?: string
          decided_at?: string | null
          failure_reason?: string | null
          id?: string
          idempotency_key?: string
          payment_id?: string
          provider_reference?: string | null
          reason?: string
          refund_request_id?: string | null
          requested_by?: string | null
          source?: Database["public"]["Enums"]["refund_source"]
          status?: Database["public"]["Enums"]["refund_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "refunds_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_refund_request_id_fkey"
            columns: ["refund_request_id"]
            isOneToOne: true
            referencedRelation: "refund_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_bookings: {
        Row: {
          closed_at: string | null
          created_at: string
          deposit_kobo: number
          fee_kobo: number
          handed_over_at: string | null
          id: string
          idempotency_key: string
          input_hash: string
          owner_id: string
          pay_by: string | null
          reference: string
          rental_item_id: string
          renter_id: string
          respond_by: string
          returned_at: string | null
          settlement_hold: boolean
          settlement_hold_dispute_id: string | null
          slot: unknown
          status: Database["public"]["Enums"]["rental_status"]
          total_kobo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          created_at?: string
          deposit_kobo: number
          fee_kobo: number
          handed_over_at?: string | null
          id?: string
          idempotency_key: string
          input_hash: string
          owner_id: string
          pay_by?: string | null
          reference: string
          rental_item_id: string
          renter_id: string
          respond_by: string
          returned_at?: string | null
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          slot: unknown
          status?: Database["public"]["Enums"]["rental_status"]
          total_kobo: number
          updated_at?: string
        }
        Update: {
          closed_at?: string | null
          created_at?: string
          deposit_kobo?: number
          fee_kobo?: number
          handed_over_at?: string | null
          id?: string
          idempotency_key?: string
          input_hash?: string
          owner_id?: string
          pay_by?: string | null
          reference?: string
          rental_item_id?: string
          renter_id?: string
          respond_by?: string
          returned_at?: string | null
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          slot?: unknown
          status?: Database["public"]["Enums"]["rental_status"]
          total_kobo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_bookings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_rental_item_id_fkey"
            columns: ["rental_item_id"]
            isOneToOne: false
            referencedRelation: "rental_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_renter_id_fkey"
            columns: ["renter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_renter_id_fkey"
            columns: ["renter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_bookings_settlement_hold_dispute_id_fkey"
            columns: ["settlement_hold_dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_events: {
        Row: {
          actor: Database["public"]["Enums"]["trade_actor"]
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["rental_status"] | null
          id: string
          metadata: NonNullable<Json>
          reason: string | null
          rental_booking_id: string
          to_status: Database["public"]["Enums"]["rental_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["trade_actor"]
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["rental_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          rental_booking_id: string
          to_status: Database["public"]["Enums"]["rental_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["trade_actor"]
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["rental_status"] | null
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          rental_booking_id?: string
          to_status?: Database["public"]["Enums"]["rental_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_events_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: false
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_items: {
        Row: {
          area_id: string
          category: string
          city_id: string
          created_at: string
          daily_kobo: number
          deleted_at: string | null
          deposit_kobo: number
          description: string
          id: string
          is_demo: boolean
          late_fee_per_day_kobo: number
          max_days: number
          min_days: number
          owner_id: string
          rules: string
          slug: string
          status: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          category: string
          city_id: string
          created_at?: string
          daily_kobo: number
          deleted_at?: string | null
          deposit_kobo?: number
          description?: string
          id?: string
          is_demo?: boolean
          late_fee_per_day_kobo?: number
          max_days?: number
          min_days?: number
          owner_id: string
          rules?: string
          slug: string
          status?: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at?: string
        }
        Update: {
          area_id?: string
          category?: string
          city_id?: string
          created_at?: string
          daily_kobo?: number
          deleted_at?: string | null
          deposit_kobo?: number
          description?: string
          id?: string
          is_demo?: boolean
          late_fee_per_day_kobo?: number
          max_days?: number
          min_days?: number
          owner_id?: string
          rules?: string
          slug?: string
          status?: Database["public"]["Enums"]["listing_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_items_area_city_fk"
            columns: ["area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "rental_items_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rental_items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rental_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["trade_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["rental_status"]
          id: string
          to_status: Database["public"]["Enums"]["rental_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["trade_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["rental_status"]
          id?: string
          to_status: Database["public"]["Enums"]["rental_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["trade_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["rental_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["rental_status"]
          updated_at?: string
        }
        Relationships: []
      }
      request_events: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["request_status"] | null
          id: string
          reason: string | null
          request_id: string
          to_status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["request_status"] | null
          id?: string
          reason?: string | null
          request_id: string
          to_status: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["request_status"] | null
          id?: string
          reason?: string | null
          request_id?: string
          to_status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_images: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          request_id: string
          sort_order: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          request_id: string
          sort_order: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          request_id?: string
          sort_order?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_images_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_invitations: {
        Row: {
          created_at: string
          id: string
          notified_at: string | null
          professional_id: string
          request_id: string
          status: Database["public"]["Enums"]["invitation_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notified_at?: string | null
          professional_id: string
          request_id: string
          status?: Database["public"]["Enums"]["invitation_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          notified_at?: string | null
          professional_id?: string
          request_id?: string
          status?: Database["public"]["Enums"]["invitation_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_invitations_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_invitations_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_private: {
        Row: {
          address_id: string
          created_at: string
          id: string
          point: unknown
          request_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address_id: string
          created_at?: string
          id?: string
          point: unknown
          request_id: string
          updated_at?: string
        }
        Update: {
          address_id?: string
          created_at?: string
          id?: string
          point?: unknown
          request_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_private_address_id_fkey"
            columns: ["address_id"]
            isOneToOne: false
            referencedRelation: "addresses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "request_private_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "service_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      request_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["service_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["request_status"]
          id: string
          to_status: Database["public"]["Enums"]["request_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["service_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["request_status"]
          id?: string
          to_status: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["service_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["request_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
        }
        Relationships: []
      }
      review_helpful_votes: {
        Row: {
          created_at: string
          id: string
          review_id: string
          updated_at: string
          voter_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          review_id: string
          updated_at?: string
          voter_id: string
        }
        Update: {
          created_at?: string
          id?: string
          review_id?: string
          updated_at?: string
          voter_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_helpful_votes_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_helpful_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_helpful_votes_voter_id_fkey"
            columns: ["voter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reports: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_reason: string | null
          details: string | null
          id: string
          reason: Database["public"]["Enums"]["review_report_reason"]
          reporter_id: string
          review_id: string
          status: Database["public"]["Enums"]["review_report_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          details?: string | null
          id?: string
          reason: Database["public"]["Enums"]["review_report_reason"]
          reporter_id: string
          review_id: string
          status?: Database["public"]["Enums"]["review_report_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          details?: string | null
          id?: string
          reason?: Database["public"]["Enums"]["review_report_reason"]
          reporter_id?: string
          review_id?: string
          status?: Database["public"]["Enums"]["review_report_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_reports_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_reports_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_responses: {
        Row: {
          body: string
          created_at: string
          id: string
          responder_id: string
          review_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          responder_id: string
          review_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          responder_id?: string
          review_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_responses_responder_id_fkey"
            columns: ["responder_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_responses_responder_id_fkey"
            columns: ["responder_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_responses_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_id: string
          body: string
          booking_id: string | null
          created_at: string
          deleted_at: string | null
          direction: Database["public"]["Enums"]["review_direction"]
          edit_count: number
          edited_at: string | null
          helpful_count: number
          hidden_reason: string | null
          id: string
          order_id: string | null
          photos: string[]
          professional_id: string | null
          rating_communication: number | null
          rating_overall: number
          rating_punctuality: number | null
          rating_quality: number | null
          rating_value: number | null
          rental_booking_id: string | null
          rental_item_id: string | null
          space_booking_id: string | null
          space_id: string | null
          status: Database["public"]["Enums"]["review_status"]
          store_id: string | null
          subject_user_id: string
          transaction_id: string | null
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at: string
          used_item_id: string | null
          would_use_again: boolean | null
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string
          booking_id?: string | null
          created_at?: string
          deleted_at?: string | null
          direction: Database["public"]["Enums"]["review_direction"]
          edit_count?: number
          edited_at?: string | null
          helpful_count?: number
          hidden_reason?: string | null
          id?: string
          order_id?: string | null
          photos?: string[]
          professional_id?: string | null
          rating_communication?: number | null
          rating_overall: number
          rating_punctuality?: number | null
          rating_quality?: number | null
          rating_value?: number | null
          rental_booking_id?: string | null
          rental_item_id?: string | null
          space_booking_id?: string | null
          space_id?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          store_id?: string | null
          subject_user_id: string
          transaction_id?: never
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
          used_item_id?: string | null
          would_use_again?: boolean | null
        }
        Update: {
          author_id?: string
          body?: string
          booking_id?: string | null
          created_at?: string
          deleted_at?: string | null
          direction?: Database["public"]["Enums"]["review_direction"]
          edit_count?: number
          edited_at?: string | null
          helpful_count?: number
          hidden_reason?: string | null
          id?: string
          order_id?: string | null
          photos?: string[]
          professional_id?: string | null
          rating_communication?: number | null
          rating_overall?: number
          rating_punctuality?: number | null
          rating_quality?: number | null
          rating_value?: number | null
          rental_booking_id?: string | null
          rental_item_id?: string | null
          space_booking_id?: string | null
          space_id?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          store_id?: string | null
          subject_user_id?: string
          transaction_id?: never
          transaction_kind?: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
          used_item_id?: string | null
          would_use_again?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: false
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_rental_item_id_fkey"
            columns: ["rental_item_id"]
            isOneToOne: false
            referencedRelation: "rental_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: false
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_used_item_id_fkey"
            columns: ["used_item_id"]
            isOneToOne: false
            referencedRelation: "used_items"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          icon: string
          id: string
          is_active: boolean
          name: string
          parent_id: string | null
          show_on_home: boolean
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name: string
          parent_id?: string | null
          show_on_home?: boolean
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          is_active?: boolean
          name?: string
          parent_id?: string | null
          show_on_home?: boolean
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      service_packages: {
        Row: {
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          includes: string[]
          is_active: boolean
          name: string
          price_kobo: number
          professional_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          includes?: string[]
          is_active?: boolean
          name: string
          price_kobo: number
          professional_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          includes?: string[]
          is_active?: boolean
          name?: string
          price_kobo?: number
          professional_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_packages_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          area_id: string
          budget_max_kobo: number
          budget_min_kobo: number
          category_id: string
          created_at: string
          customer_id: string
          deleted_at: string | null
          description: string
          expires_at: string
          flexibility: Database["public"]["Enums"]["request_flexibility"]
          id: string
          idempotency_key: string
          input_hash: string
          status: Database["public"]["Enums"]["request_status"]
          time_window: unknown
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          budget_max_kobo?: number
          budget_min_kobo?: number
          category_id: string
          created_at?: string
          customer_id: string
          deleted_at?: string | null
          description: string
          expires_at?: string
          flexibility?: Database["public"]["Enums"]["request_flexibility"]
          id?: string
          idempotency_key: string
          input_hash: string
          status?: Database["public"]["Enums"]["request_status"]
          time_window?: unknown
          updated_at?: string
        }
        Update: {
          area_id?: string
          budget_max_kobo?: number
          budget_min_kobo?: number
          category_id?: string
          created_at?: string
          customer_id?: string
          deleted_at?: string | null
          description?: string
          expires_at?: string
          flexibility?: Database["public"]["Enums"]["request_flexibility"]
          id?: string
          idempotency_key?: string
          input_hash?: string
          status?: Database["public"]["Enums"]["request_status"]
          time_window?: unknown
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      settlements: {
        Row: {
          amount_kobo: number
          attempts: number
          booking_id: string | null
          commission_kobo: number
          created_at: string
          failure_reason: string | null
          gross_kobo: number
          id: string
          order_id: string | null
          paid_at: string | null
          payee_id: string
          payout_account_id: string | null
          provider_reference: string | null
          reference: string
          rental_booking_id: string | null
          space_booking_id: string | null
          status: Database["public"]["Enums"]["settlement_status"]
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_kobo: number
          attempts?: number
          booking_id?: string | null
          commission_kobo: number
          created_at?: string
          failure_reason?: string | null
          gross_kobo: number
          id?: string
          order_id?: string | null
          paid_at?: string | null
          payee_id: string
          payout_account_id?: string | null
          provider_reference?: string | null
          reference: string
          rental_booking_id?: string | null
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["settlement_status"]
          transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
        }
        Update: {
          amount_kobo?: number
          attempts?: number
          booking_id?: string | null
          commission_kobo?: number
          created_at?: string
          failure_reason?: string | null
          gross_kobo?: number
          id?: string
          order_id?: string | null
          paid_at?: string | null
          payee_id?: string
          payout_account_id?: string | null
          provider_reference?: string | null
          reference?: string
          rental_booking_id?: string | null
          space_booking_id?: string | null
          status?: Database["public"]["Enums"]["settlement_status"]
          transaction_kind?: Database["public"]["Enums"]["transaction_kind"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_payee_id_fkey"
            columns: ["payee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_payee_id_fkey"
            columns: ["payee_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_payout_account_id_fkey"
            columns: ["payout_account_id"]
            isOneToOne: false
            referencedRelation: "payout_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_rental_booking_id_fkey"
            columns: ["rental_booking_id"]
            isOneToOne: true
            referencedRelation: "rental_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "settlements_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: true
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      space_bookings: {
        Row: {
          caution_kobo: number
          checked_in_at: string | null
          checked_out_at: string | null
          closed_at: string | null
          created_at: string
          fee_kobo: number
          guest_id: string
          guests: number
          id: string
          idempotency_key: string
          input_hash: string
          owner_id: string
          pay_by: string | null
          reference: string
          respond_by: string
          settlement_hold: boolean
          settlement_hold_dispute_id: string | null
          slot: unknown
          space_id: string
          status: Database["public"]["Enums"]["space_booking_status"]
          total_kobo: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caution_kobo: number
          checked_in_at?: string | null
          checked_out_at?: string | null
          closed_at?: string | null
          created_at?: string
          fee_kobo: number
          guest_id: string
          guests: number
          id?: string
          idempotency_key: string
          input_hash: string
          owner_id: string
          pay_by?: string | null
          reference: string
          respond_by: string
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          slot: unknown
          space_id: string
          status?: Database["public"]["Enums"]["space_booking_status"]
          total_kobo: number
          updated_at?: string
        }
        Update: {
          caution_kobo?: number
          checked_in_at?: string | null
          checked_out_at?: string | null
          closed_at?: string | null
          created_at?: string
          fee_kobo?: number
          guest_id?: string
          guests?: number
          id?: string
          idempotency_key?: string
          input_hash?: string
          owner_id?: string
          pay_by?: string | null
          reference?: string
          respond_by?: string
          settlement_hold?: boolean
          settlement_hold_dispute_id?: string | null
          slot?: unknown
          space_id?: string
          status?: Database["public"]["Enums"]["space_booking_status"]
          total_kobo?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_bookings_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_bookings_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_bookings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_bookings_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_bookings_settlement_hold_dispute_id_fkey"
            columns: ["settlement_hold_dispute_id"]
            isOneToOne: false
            referencedRelation: "disputes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_bookings_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      space_events: {
        Row: {
          actor: Database["public"]["Enums"]["trade_actor"]
          actor_id: string | null
          created_at: string
          from_status:
            | Database["public"]["Enums"]["space_booking_status"]
            | null
          id: string
          metadata: NonNullable<Json>
          reason: string | null
          space_booking_id: string
          to_status: Database["public"]["Enums"]["space_booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["trade_actor"]
          actor_id?: string | null
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["space_booking_status"]
            | null
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          space_booking_id: string
          to_status: Database["public"]["Enums"]["space_booking_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["trade_actor"]
          actor_id?: string | null
          created_at?: string
          from_status?:
            | Database["public"]["Enums"]["space_booking_status"]
            | null
          id?: string
          metadata?: NonNullable<Json>
          reason?: string | null
          space_booking_id?: string
          to_status?: Database["public"]["Enums"]["space_booking_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "space_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "space_events_space_booking_id_fkey"
            columns: ["space_booking_id"]
            isOneToOne: false
            referencedRelation: "space_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      space_transitions: {
        Row: {
          actor: Database["public"]["Enums"]["trade_actor"]
          created_at: string
          from_status: Database["public"]["Enums"]["space_booking_status"]
          id: string
          to_status: Database["public"]["Enums"]["space_booking_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          actor: Database["public"]["Enums"]["trade_actor"]
          created_at?: string
          from_status: Database["public"]["Enums"]["space_booking_status"]
          id?: string
          to_status: Database["public"]["Enums"]["space_booking_status"]
          updated_at?: string
        }
        Update: {
          actor?: Database["public"]["Enums"]["trade_actor"]
          created_at?: string
          from_status?: Database["public"]["Enums"]["space_booking_status"]
          id?: string
          to_status?: Database["public"]["Enums"]["space_booking_status"]
          updated_at?: string
        }
        Relationships: []
      }
      spaces: {
        Row: {
          area_id: string
          capacity: number
          caution_kobo: number
          city_id: string
          cleaning_fee_kobo: number
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          instant_book: boolean
          is_demo: boolean
          max_days: number
          min_days: number
          name: string
          owner_id: string
          price_per_day_kobo: number
          rules: string
          slug: string
          space_type: string
          status: Database["public"]["Enums"]["listing_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          capacity: number
          caution_kobo?: number
          city_id: string
          cleaning_fee_kobo?: number
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          instant_book?: boolean
          is_demo?: boolean
          max_days?: number
          min_days?: number
          name: string
          owner_id: string
          price_per_day_kobo: number
          rules?: string
          slug: string
          space_type: string
          status?: Database["public"]["Enums"]["listing_status"]
          updated_at?: string
        }
        Update: {
          area_id?: string
          capacity?: number
          caution_kobo?: number
          city_id?: string
          cleaning_fee_kobo?: number
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          instant_book?: boolean
          is_demo?: boolean
          max_days?: number
          min_days?: number
          name?: string
          owner_id?: string
          price_per_day_kobo?: number
          rules?: string
          slug?: string
          space_type?: string
          status?: Database["public"]["Enums"]["listing_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "spaces_area_city_fk"
            columns: ["area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "spaces_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "spaces_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_access_grants: {
        Row: {
          case_id: string
          case_type: Database["public"]["Enums"]["staff_access_case_type"]
          conversation_id: string
          created_at: string
          expires_at: string
          id: string
          reason: string
          revoked_at: string | null
          staff_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          case_type: Database["public"]["Enums"]["staff_access_case_type"]
          conversation_id: string
          created_at?: string
          expires_at?: string
          id?: string
          reason: string
          revoked_at?: string | null
          staff_id: string
          updated_at?: string
        }
        Update: {
          case_id?: string
          case_type?: Database["public"]["Enums"]["staff_access_case_type"]
          conversation_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          reason?: string
          revoked_at?: string | null
          staff_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_access_grants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_access_grants_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_access_grants_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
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
      stores: {
        Row: {
          area_id: string
          city_id: string
          created_at: string
          deleted_at: string | null
          delivery_fee_kobo: number
          description: string
          id: string
          is_demo: boolean
          logo_path: string | null
          name: string
          offers_delivery: boolean
          offers_pickup: boolean
          owner_id: string
          slug: string
          status: Database["public"]["Enums"]["listing_status"]
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          city_id: string
          created_at?: string
          deleted_at?: string | null
          delivery_fee_kobo?: number
          description?: string
          id?: string
          is_demo?: boolean
          logo_path?: string | null
          name: string
          offers_delivery?: boolean
          offers_pickup?: boolean
          owner_id: string
          slug: string
          status?: Database["public"]["Enums"]["listing_status"]
          tagline?: string
          updated_at?: string
        }
        Update: {
          area_id?: string
          city_id?: string
          created_at?: string
          deleted_at?: string | null
          delivery_fee_kobo?: number
          description?: string
          id?: string
          is_demo?: boolean
          logo_path?: string | null
          name?: string
          offers_delivery?: boolean
          offers_pickup?: boolean
          owner_id?: string
          slug?: string
          status?: Database["public"]["Enums"]["listing_status"]
          tagline?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stores_area_city_fk"
            columns: ["area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "stores_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stores_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stores_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_entitlements: {
        Row: {
          created_at: string
          id: string
          key: string
          limit_count: number
          period_end: string
          period_start: string
          professional_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          key: string
          limit_count: number
          period_end: string
          period_start: string
          professional_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          limit_count?: number
          period_end?: string
          period_start?: string
          professional_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_entitlements_professional_id_fkey"
            columns: ["professional_id"]
            isOneToOne: false
            referencedRelation: "professional_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_cases: {
        Row: {
          assigned_to: string | null
          category: Database["public"]["Enums"]["support_category"]
          closed_at: string | null
          create_idempotency_key: string
          created_at: string
          id: string
          priority: Database["public"]["Enums"]["support_priority"]
          reference: string
          requester_id: string
          sla_due_at: string
          status: Database["public"]["Enums"]["support_status"]
          subject: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category: Database["public"]["Enums"]["support_category"]
          closed_at?: string | null
          create_idempotency_key: string
          created_at?: string
          id?: string
          priority: Database["public"]["Enums"]["support_priority"]
          reference: string
          requester_id: string
          sla_due_at: string
          status?: Database["public"]["Enums"]["support_status"]
          subject: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          category?: Database["public"]["Enums"]["support_category"]
          closed_at?: string | null
          create_idempotency_key?: string
          created_at?: string
          id?: string
          priority?: Database["public"]["Enums"]["support_priority"]
          reference?: string
          requester_id?: string
          sla_due_at?: string
          status?: Database["public"]["Enums"]["support_status"]
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_cases_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_cases_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_cases_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_cases_requester_id_fkey"
            columns: ["requester_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_messages: {
        Row: {
          author_id: string
          body: string
          case_id: string
          created_at: string
          id: string
          internal: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          case_id: string
          created_at?: string
          id?: string
          internal?: boolean
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          case_id?: string
          created_at?: string
          id?: string
          internal?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_messages_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "support_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      used_items: {
        Row: {
          area_id: string
          city_id: string
          condition: Database["public"]["Enums"]["item_condition"]
          created_at: string
          deleted_at: string | null
          description: string
          id: string
          is_demo: boolean
          known_faults: string
          negotiable: boolean
          price_kobo: number
          seller_id: string
          slug: string
          status: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          city_id: string
          condition: Database["public"]["Enums"]["item_condition"]
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          known_faults?: string
          negotiable?: boolean
          price_kobo: number
          seller_id: string
          slug: string
          status?: Database["public"]["Enums"]["listing_status"]
          title: string
          updated_at?: string
        }
        Update: {
          area_id?: string
          city_id?: string
          condition?: Database["public"]["Enums"]["item_condition"]
          created_at?: string
          deleted_at?: string | null
          description?: string
          id?: string
          is_demo?: boolean
          known_faults?: string
          negotiable?: boolean
          price_kobo?: number
          seller_id?: string
          slug?: string
          status?: Database["public"]["Enums"]["listing_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "used_items_area_city_fk"
            columns: ["area_id", "city_id"]
            isOneToOne: false
            referencedRelation: "areas"
            referencedColumns: ["id", "city_id"]
          },
          {
            foreignKeyName: "used_items_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "used_items_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "used_items_seller_id_fkey"
            columns: ["seller_id"]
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
      verification_cases: {
        Row: {
          assigned_to: string | null
          category_id: string | null
          city_id: string | null
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_reason: string | null
          documents_purged_at: string | null
          id: string
          level: Database["public"]["Enums"]["verification_level"]
          status: Database["public"]["Enums"]["verification_status"]
          submit_idempotency_key: string
          updated_at: string
          user_id: string
          visit_notes: string | null
          visited_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category_id?: string | null
          city_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          documents_purged_at?: string | null
          id?: string
          level: Database["public"]["Enums"]["verification_level"]
          status?: Database["public"]["Enums"]["verification_status"]
          submit_idempotency_key: string
          updated_at?: string
          user_id: string
          visit_notes?: string | null
          visited_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          category_id?: string | null
          city_id?: string | null
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_reason?: string | null
          documents_purged_at?: string | null
          id?: string
          level?: Database["public"]["Enums"]["verification_level"]
          status?: Database["public"]["Enums"]["verification_status"]
          submit_idempotency_key?: string
          updated_at?: string
          user_id?: string
          visit_notes?: string | null
          visited_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verification_cases_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_cases_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_documents: {
        Row: {
          case_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["verification_document_kind"]
          mime_type: string
          size_bytes: number
          storage_path: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          case_id: string
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["verification_document_kind"]
          mime_type: string
          size_bytes: number
          storage_path: string
          updated_at?: string
        }
        Update: {
          case_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["verification_document_kind"]
          mime_type?: string
          size_bytes?: number
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_documents_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "verification_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_events: {
        Row: {
          attempts: number
          created_at: string
          event_type: string
          failure_code: string | null
          id: string
          payload: Json | null
          payload_hash: string
          processed_at: string | null
          provider: Database["public"]["Enums"]["webhook_provider"]
          provider_event_id: string
          signature_valid: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          event_type: string
          failure_code?: string | null
          id?: string
          payload?: Json | null
          payload_hash: string
          processed_at?: string | null
          provider: Database["public"]["Enums"]["webhook_provider"]
          provider_event_id: string
          signature_valid: boolean
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_type?: string
          failure_code?: string | null
          id?: string
          payload?: Json | null
          payload_hash?: string
          processed_at?: string | null
          provider?: Database["public"]["Enums"]["webhook_provider"]
          provider_event_id?: string
          signature_valid?: boolean
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      public_integrity_scores: {
        Row: {
          calculated_at: string | null
          is_new_provider: boolean | null
          score: number | null
          score_version: number | null
          subject_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string | null
          is_new_provider?: boolean | null
          score?: number | null
          score_version?: number | null
          subject_user_id?: string | null
        }
        Update: {
          calculated_at?: string | null
          is_new_provider?: boolean | null
          score?: number | null
          score_version?: number | null
          subject_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "integrity_scores_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrity_scores_subject_user_id_fkey"
            columns: ["subject_user_id"]
            isOneToOne: true
            referencedRelation: "public_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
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
      abandon_stale_payments: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      accept_deposit_claim: { Args: { p_claim_id: string }; Returns: string }
      accept_quote: {
        Args: { p_idempotency_key: string; p_quote_id: string }
        Returns: string
      }
      ack_storage_deletion: { Args: { p_msg_id: number }; Returns: boolean }
      add_dispute_evidence: {
        Args: { p_dispute_id: string; p_evidence: Json }
        Returns: number
      }
      add_handover_evidence: {
        Args: {
          p_booking_id: string
          p_files: Json
          p_kind: Database["public"]["Enums"]["transaction_kind"]
          p_note?: string
          p_phase: Database["public"]["Enums"]["evidence_phase"]
        }
        Returns: number
      }
      add_marketplace_role: {
        Args: { p_role: Database["public"]["Enums"]["marketplace_role"] }
        Returns: string
      }
      advance_disputes: { Args: Record<PropertyKey, never>; Returns: number }
      advance_orders: { Args: Record<PropertyKey, never>; Returns: number }
      advance_rentals_spaces: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      appeal_dispute: {
        Args: { p_body: string; p_dispute_id: string }
        Returns: string
      }
      apply_payment_result: {
        Args: {
          p_amount_kobo: number
          p_card_last4?: string
          p_card_signature?: string
          p_channel?: string
          p_currency: string
          p_provider_event_id?: string
          p_provider_reference: string
          p_reference: string
          p_status: Database["public"]["Enums"]["payment_status"]
        }
        Returns: Database["public"]["Enums"]["payment_status"]
      }
      apply_refund_result: {
        Args: {
          p_provider_reference: string
          p_reason?: string
          p_refund_id: string
          p_status: Database["public"]["Enums"]["refund_status"]
        }
        Returns: Database["public"]["Enums"]["refund_status"]
      }
      apply_settlement_result: {
        Args: {
          p_provider_reference: string
          p_reason?: string
          p_settlement_id: string
          p_status: Database["public"]["Enums"]["settlement_status"]
        }
        Returns: Database["public"]["Enums"]["settlement_status"]
      }
      assign_dispute: {
        Args: { p_dispute_id: string; p_officer: string; p_reason: string }
        Returns: string
      }
      auto_confirm_bookings: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      block_user: { Args: { p_user_id: string }; Returns: string }
      booking_address: {
        Args: { p_booking_id: string }
        Returns: {
          label: string
          landmark: string
          line: string
          point: unknown
        }[]
      }
      booking_transition: {
        Args: {
          p_booking_id: string
          p_metadata?: Json
          p_reason: string
          p_to: Database["public"]["Enums"]["booking_status"]
        }
        Returns: string
      }
      can_call: { Args: { p_conversation_id: string }; Returns: boolean }
      claim_due_settlements: {
        Args: { p_limit?: number }
        Returns: {
          amount_kobo: number
          payee_id: string
          recipient_code: string
          reference: string
          settlement_id: string
        }[]
      }
      claim_refunds: {
        Args: { p_limit?: number }
        Returns: {
          amount_kobo: number
          payment_reference: string
          provider_reference: string
          refund_id: string
        }[]
      }
      claim_storage_deletions: {
        Args: { p_batch?: number }
        Returns: {
          bucket: string
          msg_id: number
          path: string
        }[]
      }
      claim_verification_case: {
        Args: { p_case_id: string; p_reason: string }
        Returns: string
      }
      close_call: {
        Args: {
          p_call_id: string
          p_ended_at: string
          p_started_at: string
          p_status: Database["public"]["Enums"]["call_status"]
        }
        Returns: string
      }
      create_order: {
        Args: {
          p_address_id: string
          p_delivery_note: string
          p_fulfilment: Database["public"]["Enums"]["fulfilment_mode"]
          p_idempotency_key: string
          p_items: Json
        }
        Returns: string
      }
      create_payment_intent: {
        Args: {
          p_idempotency_key: string
          p_kind: Database["public"]["Enums"]["transaction_kind"]
          p_payer_id: string
          p_transaction_id: string
        }
        Returns: Json
      }
      create_rental_booking: {
        Args: {
          p_end: string
          p_idempotency_key: string
          p_rental_item_id: string
          p_start: string
        }
        Returns: string
      }
      create_service_request: { Args: { p_payload: Json }; Returns: string }
      create_space_booking: {
        Args: {
          p_end: string
          p_guests: number
          p_idempotency_key: string
          p_space_id: string
          p_start: string
        }
        Returns: string
      }
      create_support_case: {
        Args: {
          p_body: string
          p_category: Database["public"]["Enums"]["support_category"]
          p_idempotency_key: string
          p_subject: string
        }
        Returns: string
      }
      decide_appeal: {
        Args: {
          p_appeal_id: string
          p_reason: string
          p_result: Database["public"]["Enums"]["appeal_status"]
        }
        Returns: string
      }
      decide_dispute: {
        Args: {
          p_dispute_id: string
          p_integrity_points: number
          p_outcome: Database["public"]["Enums"]["dispute_outcome"]
          p_reason: string
          p_refund_amount_kobo: number
        }
        Returns: string
      }
      decide_moderation_report: {
        Args: {
          p_action: Database["public"]["Enums"]["moderation_action_type"]
          p_reason: string
          p_report_id: string
        }
        Returns: string
      }
      decide_refund: {
        Args: {
          p_decision: Database["public"]["Enums"]["refund_status"]
          p_reason: string
          p_refund_id: string
        }
        Returns: string
      }
      decide_refund_request: {
        Args: {
          p_decision: Database["public"]["Enums"]["refund_request_status"]
          p_reason: string
          p_request_id: string
        }
        Returns: string
      }
      decide_review_report: {
        Args: {
          p_decision: Database["public"]["Enums"]["review_report_status"]
          p_reason: string
          p_report_id: string
        }
        Returns: string
      }
      decide_verification: {
        Args: {
          p_case_id: string
          p_decision: Database["public"]["Enums"]["verification_status"]
          p_reason: string
        }
        Returns: string
      }
      delete_message_for_everyone: {
        Args: { p_message_id: string }
        Returns: string
      }
      edit_review: {
        Args: {
          p_body: string
          p_photos?: string[]
          p_ratings: Json
          p_review_id: string
          p_would_use_again?: boolean
        }
        Returns: string
      }
      expire_requests_and_quotes: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_or_create_conversation: {
        Args: {
          p_context_id: string
          p_context_type: Database["public"]["Enums"]["conversation_context"]
          p_other_user_id: string
        }
        Returns: string
      }
      grant_conversation_access: {
        Args: {
          p_case_id: string
          p_case_type: Database["public"]["Enums"]["staff_access_case_type"]
          p_conversation_id: string
          p_reason: string
        }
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
      list_leads: {
        Args: Record<PropertyKey, never>
        Returns: {
          age_minutes: number
          area_name: string
          budget_max_kobo: number
          budget_min_kobo: number
          category_name: string
          created_at: string
          description: string
          distance_km: number
          quote_count: number
          request_id: string
          requested_window: unknown
          status: Database["public"]["Enums"]["invitation_status"]
        }[]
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
      mark_conversation_read: {
        Args: { p_conversation_id: string; p_up_to_message_id: string }
        Returns: number
      }
      mark_payment_initialised: {
        Args: { p_ok: boolean; p_payment_id: string; p_reason?: string }
        Returns: Database["public"]["Enums"]["payment_status"]
      }
      mark_webhook_processed: {
        Args: {
          p_event_id: string
          p_failure_code?: string
          p_provider: Database["public"]["Enums"]["webhook_provider"]
        }
        Returns: undefined
      }
      match_professionals: {
        Args: { p_request_id: string }
        Returns: {
          distance_km: number
          is_new_provider: boolean
          professional_id: string
          score: number
        }[]
      }
      note_refund_provider_reference: {
        Args: { p_provider_reference: string; p_refund_id: string }
        Returns: boolean
      }
      open_call: {
        Args: { p_caller_id: string; p_conversation_id: string }
        Returns: string
      }
      open_dispute: {
        Args: {
          p_description: string
          p_desired_outcome: Database["public"]["Enums"]["dispute_desired_outcome"]
          p_evidence?: Json
          p_idempotency_key: string
          p_issue: Database["public"]["Enums"]["dispute_issue"]
          p_transaction_id: string
          p_transaction_kind: Database["public"]["Enums"]["transaction_kind"]
        }
        Returns: string
      }
      open_verification_document: {
        Args: { p_document_id: string; p_reason: string }
        Returns: string
      }
      pause_role: {
        Args: { p_role: Database["public"]["Enums"]["marketplace_role"] }
        Returns: string
      }
      purge_verification_documents: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      raise_fraud_flag: {
        Args: {
          p_entity_id?: string
          p_entity_type?: string
          p_reason: string
          p_rule: string
          p_severity: Database["public"]["Enums"]["fraud_flag_severity"]
          p_subject: string
        }
        Returns: string
      }
      read_professional_private: {
        Args: { p_professional_id: string; p_reason: string }
        Returns: {
          base_point: unknown
          phone: string
        }[]
      }
      recompute_all_integrity_scores: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      recompute_integrity_score: {
        Args: { p_user_id: string }
        Returns: number
      }
      record_device_fingerprint: {
        Args: { p_account_id: string; p_fingerprint_hash: string }
        Returns: string
      }
      record_field_visit: {
        Args: { p_case_id: string; p_notes: string; p_photos: Json }
        Returns: string
      }
      record_webhook_event: {
        Args: {
          p_event_id: string
          p_event_type: string
          p_payload: Json
          p_payload_hash: string
          p_provider: Database["public"]["Enums"]["webhook_provider"]
          p_signature_valid: boolean
        }
        Returns: boolean
      }
      remove_address: { Args: { p_address_id: string }; Returns: boolean }
      remove_device: { Args: { p_device_id: string }; Returns: boolean }
      reply_support_case: {
        Args: { p_body: string; p_case_id: string; p_internal?: boolean }
        Returns: string
      }
      report_content: {
        Args: {
          p_details?: string
          p_reason: Database["public"]["Enums"]["moderation_reason"]
          p_subject_id: string
          p_subject_type: Database["public"]["Enums"]["moderation_subject"]
        }
        Returns: string
      }
      report_message: {
        Args: {
          p_details?: string
          p_message_id: string
          p_reason: Database["public"]["Enums"]["message_report_reason"]
        }
        Returns: string
      }
      report_review: {
        Args: {
          p_details?: string
          p_reason: Database["public"]["Enums"]["review_report_reason"]
          p_review_id: string
        }
        Returns: string
      }
      respond_dispute: {
        Args: { p_body: string; p_dispute_id: string; p_evidence?: Json }
        Returns: string
      }
      respond_to_review: {
        Args: { p_body: string; p_review_id: string }
        Returns: string
      }
      review_fraud_flag: {
        Args: {
          p_flag_id: string
          p_reason: string
          p_status: Database["public"]["Enums"]["fraud_flag_status"]
        }
        Returns: string
      }
      revoke_conversation_access: {
        Args: { p_grant_id: string; p_reason: string }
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
      save_help_article: {
        Args: {
          p_body: string
          p_category: Database["public"]["Enums"]["support_category"]
          p_is_published: boolean
          p_reason: string
          p_slug: string
          p_title: string
        }
        Returns: string
      }
      save_product: {
        Args: { p_product: Json; p_product_id: string; p_store_id: string }
        Returns: string
      }
      save_rental_item: {
        Args: { p_item: Json; p_item_id: string }
        Returns: string
      }
      save_space: {
        Args: { p_space: Json; p_space_id: string }
        Returns: string
      }
      save_store: {
        Args: { p_store: Json; p_store_id: string }
        Returns: string
      }
      save_used_item: {
        Args: { p_item: Json; p_item_id: string }
        Returns: string
      }
      schedule_settlements: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      send_message: {
        Args: {
          p_attachments?: Json
          p_body: string
          p_client_id: string
          p_conversation_id: string
          p_kind: Database["public"]["Enums"]["message_kind"]
          p_metadata: Json
        }
        Returns: {
          body: string | null
          client_id: string | null
          conversation_id: string
          created_at: string
          deleted_for_everyone_at: string | null
          id: string
          kind: Database["public"]["Enums"]["message_kind"]
          metadata: NonNullable<Json>
          sender_id: string | null
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_quote: {
        Args: {
          p_idempotency_key: string
          p_payload: Json
          p_request_id: string
        }
        Returns: string
      }
      set_payout_account: {
        Args: {
          p_account_last4: string
          p_account_name: string
          p_bank_code: string
          p_owner_id: string
          p_recipient_code: string
        }
        Returns: string
      }
      set_product_stock: {
        Args: { p_available: number; p_product_id: string }
        Returns: number
      }
      set_review_helpful: {
        Args: { p_helpful: boolean; p_review_id: string }
        Returns: number
      }
      set_support_case_status: {
        Args: {
          p_case_id: string
          p_reason: string
          p_status: Database["public"]["Enums"]["support_status"]
        }
        Returns: string
      }
      submit_deposit_claim: {
        Args: {
          p_booking_id: string
          p_kind: Database["public"]["Enums"]["transaction_kind"]
          p_lines: Json
          p_note: string
        }
        Returns: string
      }
      submit_review: {
        Args: {
          p_body?: string
          p_photos?: string[]
          p_ratings: Json
          p_transaction_id: string
          p_transaction_kind: Database["public"]["Enums"]["transaction_kind"]
          p_would_use_again?: boolean
        }
        Returns: string
      }
      submit_verification: {
        Args: {
          p_category_id: string
          p_documents: Json
          p_idempotency_key: string
          p_level: Database["public"]["Enums"]["verification_level"]
        }
        Returns: string
      }
      transition_order: {
        Args: {
          p_order_id: string
          p_reason?: string
          p_to: Database["public"]["Enums"]["order_status"]
        }
        Returns: string
      }
      transition_rental: {
        Args: {
          p_id: string
          p_reason?: string
          p_to: Database["public"]["Enums"]["rental_status"]
        }
        Returns: string
      }
      transition_space: {
        Args: {
          p_id: string
          p_reason?: string
          p_to: Database["public"]["Enums"]["space_booking_status"]
        }
        Returns: string
      }
      unblock_user: { Args: { p_user_id: string }; Returns: boolean }
    }
    Enums: {
      appeal_status: "pending" | "upheld" | "overturned"
      booking_payment_mode: "pay_full" | "pay_deposit" | "pay_on_completion"
      booking_payment_state: "unpaid" | "paid" | "refunded"
      booking_status:
        | "awaiting_provider"
        | "confirmed"
        | "on_the_way"
        | "arrived"
        | "work_started"
        | "work_completed"
        | "correction_requested"
        | "customer_confirmed"
        | "reviewed"
        | "cancelled"
        | "no_show"
        | "disputed"
        | "resolved"
      call_status: "ringing" | "completed" | "missed" | "declined" | "failed"
      conversation_context:
        | "service_request"
        | "booking"
        | "product"
        | "order"
        | "rental"
        | "space"
        | "support"
        | "dispute"
      deposit_claim_status:
        | "submitted"
        | "accepted"
        | "auto_accepted"
        | "disputed"
      dispute_actor: "claimant" | "respondent" | "resolution" | "system"
      dispute_desired_outcome:
        | "correction"
        | "partial_refund"
        | "full_refund"
        | "replacement"
        | "other"
      dispute_issue:
        | "provider_no_show"
        | "customer_no_show"
        | "incomplete_work"
        | "poor_service"
        | "incorrect_price"
        | "product_not_delivered"
        | "product_not_as_described"
        | "undisclosed_fault"
        | "rental_damage"
        | "late_rental_return"
        | "deposit_disagreement"
        | "space_not_as_described"
        | "space_owner_cancelled"
        | "pay_not_delivered"
        | "harassment"
        | "fraud"
        | "fake_review"
        | "payment_dispute"
      dispute_outcome:
        | "no_action"
        | "warning"
        | "service_correction"
        | "partial_refund"
        | "full_refund"
        | "replacement"
        | "review_removal"
        | "score_adjustment"
        | "account_restriction"
        | "temporary_suspension"
        | "permanent_suspension_recommended"
      dispute_status:
        | "awaiting_response"
        | "under_review"
        | "decided"
        | "appealed"
        | "closed"
      evidence_kind: "photo" | "video" | "document"
      evidence_phase: "handover" | "return"
      fraud_flag_severity: "low" | "medium" | "high"
      fraud_flag_status: "open" | "reviewing" | "confirmed" | "dismissed"
      fulfilment_mode: "pickup" | "delivery"
      integrity_event_type:
        | "phone_verified"
        | "identity_verified"
        | "business_verified"
        | "category_verified"
        | "field_verified"
        | "job_completed"
        | "positive_review"
        | "negative_review"
        | "no_show"
        | "confirmed_complaint"
        | "provider_cancellation"
        | "fake_listing_confirmed"
        | "fake_review_confirmed"
        | "appeal_successful"
        | "late_rental_return"
        | "warning"
        | "score_adjustment"
      invitation_status: "new" | "quoted" | "declined" | "expired"
      item_condition: "new" | "like_new" | "good" | "fair" | "for_parts"
      listing_status:
        | "draft"
        | "active"
        | "paused"
        | "reserved"
        | "sold"
        | "removed"
      marketplace_role:
        | "customer"
        | "professional"
        | "vendor"
        | "seller"
        | "rental_owner"
        | "space_owner"
        | "business_owner"
        | "agent"
      message_kind:
        | "text"
        | "image"
        | "voice"
        | "document"
        | "product_card"
        | "quote_card"
        | "booking_card"
        | "location"
        | "system"
      message_report_reason:
        | "fraud"
        | "harassment"
        | "hate_speech"
        | "sexual_content"
        | "spam"
        | "off_platform_payment"
        | "privacy_violation"
        | "other"
      message_report_status: "open" | "actioned" | "dismissed"
      moderation_action_type:
        | "approve"
        | "remove"
        | "request_edit"
        | "warn_user"
        | "temporary_suspend"
        | "escalate"
        | "dismiss"
      moderation_reason:
        | "fraud"
        | "fake_account"
        | "stolen_item"
        | "counterfeit_item"
        | "harassment"
        | "hate_speech"
        | "sexual_content"
        | "spam"
        | "prohibited_item"
        | "misleading_information"
        | "privacy_violation"
        | "intellectual_property"
      moderation_report_status: "open" | "actioned" | "dismissed" | "escalated"
      moderation_subject:
        | "user"
        | "professional"
        | "product"
        | "store"
        | "rental"
        | "space"
        | "message"
        | "review"
        | "place"
        | "image"
      order_status:
        | "pending_payment"
        | "awaiting_seller"
        | "confirmed"
        | "preparing"
        | "ready_for_pickup"
        | "sent"
        | "delivered"
        | "customer_confirmed"
        | "cancelled"
        | "refunded"
        | "disputed"
        | "resolved"
      payment_purpose: "full" | "deposit" | "balance"
      payment_status:
        | "created"
        | "pending"
        | "successful"
        | "failed"
        | "abandoned"
        | "partially_refunded"
        | "refunded"
        | "reversed"
      professional_plan: "free" | "basic" | "pro"
      professional_status: "draft" | "active" | "paused" | "suspended"
      profile_state: "pending" | "active" | "suspended" | "deleted"
      quotation_status: "sent" | "accepted" | "declined" | "expired"
      refund_request_status: "pending" | "approved" | "rejected" | "withdrawn"
      refund_source:
        | "customer_cancellation"
        | "provider_cancellation"
        | "failed_fulfilment"
        | "late_payment"
        | "deposit_return"
        | "resolution_decision"
      refund_status:
        | "requested"
        | "approved"
        | "rejected"
        | "processing"
        | "succeeded"
        | "failed"
      rental_status:
        | "requested"
        | "approved"
        | "declined"
        | "expired"
        | "paid"
        | "handed_over"
        | "active"
        | "overdue"
        | "returned"
        | "deposit_claim"
        | "completed"
        | "cancelled"
        | "disputed"
        | "resolved"
      request_flexibility: "asap" | "fixed" | "flexible"
      request_status:
        | "draft"
        | "open"
        | "quoted"
        | "selected"
        | "booked"
        | "in_progress"
        | "completed"
        | "cancelled"
        | "expired"
        | "disputed"
        | "resolved"
      review_direction: "customer_to_provider" | "provider_to_customer"
      review_report_reason:
        | "fake"
        | "abusive"
        | "personal_information"
        | "hate_speech"
        | "unrelated"
        | "fraudulent"
      review_report_status: "open" | "kept" | "removed"
      review_status: "published" | "hidden"
      service_actor: "customer" | "professional" | "system" | "resolution"
      service_pricing_type: "fixed" | "hour" | "day" | "job"
      settlement_status:
        | "scheduled"
        | "processing"
        | "paid"
        | "failed"
        | "cancelled"
      space_booking_status:
        | "requested"
        | "approved"
        | "declined"
        | "expired"
        | "confirmed"
        | "checked_in"
        | "checked_out"
        | "deposit_claim"
        | "completed"
        | "cancelled"
        | "disputed"
        | "resolved"
      staff_access_case_type:
        | "support_case"
        | "dispute"
        | "message_report"
        | "fraud_flag"
      staff_role:
        | "support"
        | "verification"
        | "moderator"
        | "finance"
        | "resolution"
        | "city_manager"
        | "admin"
        | "super_admin"
      support_category:
        | "account"
        | "payment"
        | "proximart_pay"
        | "booking"
        | "product_or_order"
        | "rental"
        | "space"
        | "verification"
        | "subscription"
        | "safety"
        | "technical"
        | "other"
      support_priority: "urgent" | "high" | "normal"
      support_status:
        | "open"
        | "waiting_for_user"
        | "waiting_for_support"
        | "resolved"
        | "closed"
      trade_actor: "customer" | "provider" | "system" | "resolution"
      transaction_kind:
        | "booking"
        | "order"
        | "rental"
        | "space_booking"
        | "bill_purchase"
      verification_document_kind:
        | "nin_slip"
        | "national_id"
        | "voters_card"
        | "drivers_licence"
        | "passport"
        | "selfie"
        | "cac_certificate"
        | "business_name_registration"
        | "trade_certificate"
        | "association_card"
        | "licence"
        | "job_evidence"
        | "field_photo"
      verification_level: "identity" | "business" | "category" | "field"
      verification_status:
        | "submitted"
        | "in_review"
        | "approved"
        | "rejected"
        | "cancelled"
      webhook_provider: "paystack"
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
      appeal_status: ["pending", "upheld", "overturned"],
      booking_payment_mode: ["pay_full", "pay_deposit", "pay_on_completion"],
      booking_payment_state: ["unpaid", "paid", "refunded"],
      booking_status: [
        "awaiting_provider",
        "confirmed",
        "on_the_way",
        "arrived",
        "work_started",
        "work_completed",
        "correction_requested",
        "customer_confirmed",
        "reviewed",
        "cancelled",
        "no_show",
        "disputed",
        "resolved",
      ],
      call_status: ["ringing", "completed", "missed", "declined", "failed"],
      conversation_context: [
        "service_request",
        "booking",
        "product",
        "order",
        "rental",
        "space",
        "support",
        "dispute",
      ],
      deposit_claim_status: [
        "submitted",
        "accepted",
        "auto_accepted",
        "disputed",
      ],
      dispute_actor: ["claimant", "respondent", "resolution", "system"],
      dispute_desired_outcome: [
        "correction",
        "partial_refund",
        "full_refund",
        "replacement",
        "other",
      ],
      dispute_issue: [
        "provider_no_show",
        "customer_no_show",
        "incomplete_work",
        "poor_service",
        "incorrect_price",
        "product_not_delivered",
        "product_not_as_described",
        "undisclosed_fault",
        "rental_damage",
        "late_rental_return",
        "deposit_disagreement",
        "space_not_as_described",
        "space_owner_cancelled",
        "pay_not_delivered",
        "harassment",
        "fraud",
        "fake_review",
        "payment_dispute",
      ],
      dispute_outcome: [
        "no_action",
        "warning",
        "service_correction",
        "partial_refund",
        "full_refund",
        "replacement",
        "review_removal",
        "score_adjustment",
        "account_restriction",
        "temporary_suspension",
        "permanent_suspension_recommended",
      ],
      dispute_status: [
        "awaiting_response",
        "under_review",
        "decided",
        "appealed",
        "closed",
      ],
      evidence_kind: ["photo", "video", "document"],
      evidence_phase: ["handover", "return"],
      fraud_flag_severity: ["low", "medium", "high"],
      fraud_flag_status: ["open", "reviewing", "confirmed", "dismissed"],
      fulfilment_mode: ["pickup", "delivery"],
      integrity_event_type: [
        "phone_verified",
        "identity_verified",
        "business_verified",
        "category_verified",
        "field_verified",
        "job_completed",
        "positive_review",
        "negative_review",
        "no_show",
        "confirmed_complaint",
        "provider_cancellation",
        "fake_listing_confirmed",
        "fake_review_confirmed",
        "appeal_successful",
        "late_rental_return",
        "warning",
        "score_adjustment",
      ],
      invitation_status: ["new", "quoted", "declined", "expired"],
      item_condition: ["new", "like_new", "good", "fair", "for_parts"],
      listing_status: [
        "draft",
        "active",
        "paused",
        "reserved",
        "sold",
        "removed",
      ],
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
      message_kind: [
        "text",
        "image",
        "voice",
        "document",
        "product_card",
        "quote_card",
        "booking_card",
        "location",
        "system",
      ],
      message_report_reason: [
        "fraud",
        "harassment",
        "hate_speech",
        "sexual_content",
        "spam",
        "off_platform_payment",
        "privacy_violation",
        "other",
      ],
      message_report_status: ["open", "actioned", "dismissed"],
      moderation_action_type: [
        "approve",
        "remove",
        "request_edit",
        "warn_user",
        "temporary_suspend",
        "escalate",
        "dismiss",
      ],
      moderation_reason: [
        "fraud",
        "fake_account",
        "stolen_item",
        "counterfeit_item",
        "harassment",
        "hate_speech",
        "sexual_content",
        "spam",
        "prohibited_item",
        "misleading_information",
        "privacy_violation",
        "intellectual_property",
      ],
      moderation_report_status: ["open", "actioned", "dismissed", "escalated"],
      moderation_subject: [
        "user",
        "professional",
        "product",
        "store",
        "rental",
        "space",
        "message",
        "review",
        "place",
        "image",
      ],
      order_status: [
        "pending_payment",
        "awaiting_seller",
        "confirmed",
        "preparing",
        "ready_for_pickup",
        "sent",
        "delivered",
        "customer_confirmed",
        "cancelled",
        "refunded",
        "disputed",
        "resolved",
      ],
      payment_purpose: ["full", "deposit", "balance"],
      payment_status: [
        "created",
        "pending",
        "successful",
        "failed",
        "abandoned",
        "partially_refunded",
        "refunded",
        "reversed",
      ],
      professional_plan: ["free", "basic", "pro"],
      professional_status: ["draft", "active", "paused", "suspended"],
      profile_state: ["pending", "active", "suspended", "deleted"],
      quotation_status: ["sent", "accepted", "declined", "expired"],
      refund_request_status: ["pending", "approved", "rejected", "withdrawn"],
      refund_source: [
        "customer_cancellation",
        "provider_cancellation",
        "failed_fulfilment",
        "late_payment",
        "deposit_return",
        "resolution_decision",
      ],
      refund_status: [
        "requested",
        "approved",
        "rejected",
        "processing",
        "succeeded",
        "failed",
      ],
      rental_status: [
        "requested",
        "approved",
        "declined",
        "expired",
        "paid",
        "handed_over",
        "active",
        "overdue",
        "returned",
        "deposit_claim",
        "completed",
        "cancelled",
        "disputed",
        "resolved",
      ],
      request_flexibility: ["asap", "fixed", "flexible"],
      request_status: [
        "draft",
        "open",
        "quoted",
        "selected",
        "booked",
        "in_progress",
        "completed",
        "cancelled",
        "expired",
        "disputed",
        "resolved",
      ],
      review_direction: ["customer_to_provider", "provider_to_customer"],
      review_report_reason: [
        "fake",
        "abusive",
        "personal_information",
        "hate_speech",
        "unrelated",
        "fraudulent",
      ],
      review_report_status: ["open", "kept", "removed"],
      review_status: ["published", "hidden"],
      service_actor: ["customer", "professional", "system", "resolution"],
      service_pricing_type: ["fixed", "hour", "day", "job"],
      settlement_status: [
        "scheduled",
        "processing",
        "paid",
        "failed",
        "cancelled",
      ],
      space_booking_status: [
        "requested",
        "approved",
        "declined",
        "expired",
        "confirmed",
        "checked_in",
        "checked_out",
        "deposit_claim",
        "completed",
        "cancelled",
        "disputed",
        "resolved",
      ],
      staff_access_case_type: [
        "support_case",
        "dispute",
        "message_report",
        "fraud_flag",
      ],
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
      support_category: [
        "account",
        "payment",
        "proximart_pay",
        "booking",
        "product_or_order",
        "rental",
        "space",
        "verification",
        "subscription",
        "safety",
        "technical",
        "other",
      ],
      support_priority: ["urgent", "high", "normal"],
      support_status: [
        "open",
        "waiting_for_user",
        "waiting_for_support",
        "resolved",
        "closed",
      ],
      trade_actor: ["customer", "provider", "system", "resolution"],
      transaction_kind: [
        "booking",
        "order",
        "rental",
        "space_booking",
        "bill_purchase",
      ],
      verification_document_kind: [
        "nin_slip",
        "national_id",
        "voters_card",
        "drivers_licence",
        "passport",
        "selfie",
        "cac_certificate",
        "business_name_registration",
        "trade_certificate",
        "association_card",
        "licence",
        "job_evidence",
        "field_photo",
      ],
      verification_level: ["identity", "business", "category", "field"],
      verification_status: [
        "submitted",
        "in_review",
        "approved",
        "rejected",
        "cancelled",
      ],
      webhook_provider: ["paystack"],
    },
  },
} as const
