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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_alerts: {
        Row: {
          alert_date: string
          created_at: string
          details: NonNullable<Json>
          id: string
          kind: string
          message: string
        }
        ComputedFields: never
        Insert: {
          alert_date?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind: string
          message: string
        }
        Update: {
          alert_date?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          kind?: string
          message?: string
        }
        Relationships: []
      }
      ai_agents: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          last_run_at: string | null
          model: string
          name: string
          prompt: string
          runs_count: number
          tools: string[] | null
          updated_at: string
          user_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          model?: string
          name: string
          prompt: string
          runs_count?: number
          tools?: string[] | null
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          model?: string
          name?: string
          prompt?: string
          runs_count?: number
          tools?: string[] | null
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: []
      }
      ai_message_usage: {
        Row: {
          created_at: string
          messages_used: number
          period_start: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          messages_used?: number
          period_start: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          messages_used?: number
          period_start?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_settings: {
        Row: {
          setting_key: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_usage_logs: {
        Row: {
          created_at: string
          error_code: string | null
          id: string
          input_tokens: number
          lead_id: string | null
          model: string | null
          output_tokens: number
          success: boolean
          task: string
          tools: string[] | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_code?: string | null
          id?: string
          input_tokens?: number
          lead_id?: string | null
          model?: string | null
          output_tokens?: number
          success?: boolean
          task: string
          tools?: string[] | null
          user_id: string
        }
        Update: {
          created_at?: string
          error_code?: string | null
          id?: string
          input_tokens?: number
          lead_id?: string | null
          model?: string | null
          output_tokens?: number
          success?: boolean
          task?: string
          tools?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      app_user_connections: {
        Row: {
          account_email: string | null
          connection_key_ciphertext: string
          connector_id: string
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_email?: string | null
          connection_key_ciphertext: string
          connector_id: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_email?: string | null
          connection_key_ciphertext?: string
          connector_id?: string
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      assistant_messages: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          id: string
          role: string
          thread_id: string
          ui: NonNullable<Json>
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          created_at?: string
          id?: string
          role: string
          thread_id: string
          ui?: NonNullable<Json>
          user_id: string
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          id?: string
          role?: string
          thread_id?: string
          ui?: NonNullable<Json>
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "assistant_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_pending_actions: {
        Row: {
          args: NonNullable<Json>
          created_at: string
          credit_cost: number
          expires_at: string
          id: string
          other_results: NonNullable<Json>
          status: string
          summary: string
          thread_id: string
          tool: string
          tool_use_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          args: NonNullable<Json>
          created_at?: string
          credit_cost?: number
          expires_at?: string
          id?: string
          other_results?: NonNullable<Json>
          status?: string
          summary: string
          thread_id: string
          tool: string
          tool_use_id: string
          user_id: string
        }
        Update: {
          args?: NonNullable<Json>
          created_at?: string
          credit_cost?: number
          expires_at?: string
          id?: string
          other_results?: NonNullable<Json>
          status?: string
          summary?: string
          thread_id?: string
          tool?: string
          tool_use_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assistant_pending_actions_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "assistant_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      assistant_threads: {
        Row: {
          automation_id: string | null
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          automation_id?: string | null
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          automation_id?: string | null
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          field_name: string | null
          id: string
          new_value: string | null
          old_value: string | null
          performed_at: string
          performed_by: string | null
          reason: string | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          field_name?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
          performed_at?: string
          performed_by?: string | null
          reason?: string | null
          record_id: string
          table_name: string
        }
        Update: {
          action?: string
          field_name?: string | null
          id?: string
          new_value?: string | null
          old_value?: string | null
          performed_at?: string
          performed_by?: string | null
          reason?: string | null
          record_id?: string
          table_name?: string
        }
        Relationships: []
      }
      automation_runs: {
        Row: {
          automation_id: string
          created_at: string
          credits_spent: number
          id: string
          run_date: string
          status: string
          summary: string | null
          thread_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          automation_id: string
          created_at?: string
          credits_spent?: number
          id?: string
          run_date: string
          status?: string
          summary?: string | null
          thread_id?: string | null
          user_id: string
        }
        Update: {
          automation_id?: string
          created_at?: string
          credits_spent?: number
          id?: string
          run_date?: string
          status?: string
          summary?: string | null
          thread_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "automation_runs_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "automations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "automation_runs_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "assistant_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      automations: {
        Row: {
          created_at: string
          credit_cap: number
          days: number[]
          enabled: boolean
          id: string
          instructions: string
          last_run_at: string | null
          name: string
          run_time: string
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credit_cap?: number
          days?: number[]
          enabled?: boolean
          id?: string
          instructions: string
          last_run_at?: string | null
          name: string
          run_time?: string
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credit_cap?: number
          days?: number[]
          enabled?: boolean
          id?: string
          instructions?: string
          last_run_at?: string | null
          name?: string
          run_time?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      backup_jobs: {
        Row: {
          created_at: string
          created_by: string | null
          date_range_days: number | null
          day_of_week: number | null
          destination_config: Json | null
          destination_type: string
          export_format: string | null
          frequency: string
          hour: number | null
          id: string
          include_analytics: boolean | null
          include_audit_log: boolean | null
          include_leads: boolean | null
          is_active: boolean | null
          last_run_at: string | null
          last_run_record_count: number | null
          last_run_status: string | null
          lead_status_filter: string[] | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          date_range_days?: number | null
          day_of_week?: number | null
          destination_config?: Json | null
          destination_type: string
          export_format?: string | null
          frequency?: string
          hour?: number | null
          id?: string
          include_analytics?: boolean | null
          include_audit_log?: boolean | null
          include_leads?: boolean | null
          is_active?: boolean | null
          last_run_at?: string | null
          last_run_record_count?: number | null
          last_run_status?: string | null
          lead_status_filter?: string[] | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          date_range_days?: number | null
          day_of_week?: number | null
          destination_config?: Json | null
          destination_type?: string
          export_format?: string | null
          frequency?: string
          hour?: number | null
          id?: string
          include_analytics?: boolean | null
          include_audit_log?: boolean | null
          include_leads?: boolean | null
          is_active?: boolean | null
          last_run_at?: string | null
          last_run_record_count?: number | null
          last_run_status?: string | null
          lead_status_filter?: string[] | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      blocked_domains: {
        Row: {
          block_count: number | null
          block_reason: string | null
          blocked_at: string
          domain: string
          http_status: number | null
          id: string
          last_attempt_at: string
          retry_after: string | null
        }
        ComputedFields: never
        Insert: {
          block_count?: number | null
          block_reason?: string | null
          blocked_at?: string
          domain: string
          http_status?: number | null
          id?: string
          last_attempt_at?: string
          retry_after?: string | null
        }
        Update: {
          block_count?: number | null
          block_reason?: string | null
          blocked_at?: string
          domain?: string
          http_status?: number | null
          id?: string
          last_attempt_at?: string
          retry_after?: string | null
        }
        Relationships: []
      }
      booking_events: {
        Row: {
          created_at: string
          external_id: string
          id: string
          lead_id: string | null
          starts_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_id: string
          id?: string
          lead_id?: string | null
          starts_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          external_id?: string
          id?: string
          lead_id?: string | null
          starts_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      booking_integrations: {
        Row: {
          created_at: string
          last_event_at: string | null
          provider: string
          signing_secret: string
          user_id: string
          webhook_token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          last_event_at?: string | null
          provider?: string
          signing_secret: string
          user_id: string
          webhook_token: string
        }
        Update: {
          created_at?: string
          last_event_at?: string | null
          provider?: string
          signing_secret?: string
          user_id?: string
          webhook_token?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          ai_qualified: boolean | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          sender_type: string
          session_id: string
          visitor_email: string | null
          visitor_name: string | null
          visitor_phone: string | null
        }
        ComputedFields: never
        Insert: {
          ai_qualified?: boolean | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          sender_type: string
          session_id?: string
          visitor_email?: string | null
          visitor_name?: string | null
          visitor_phone?: string | null
        }
        Update: {
          ai_qualified?: boolean | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          sender_type?: string
          session_id?: string
          visitor_email?: string | null
          visitor_name?: string | null
          visitor_phone?: string | null
        }
        Relationships: []
      }
      city_exclusivities: {
        Row: {
          city_key: string
          city_label: string
          created_at: string
          id: string
          status: string
          stripe_session_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city_key: string
          city_label: string
          created_at?: string
          id?: string
          status?: string
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          city_key?: string
          city_label?: string
          created_at?: string
          id?: string
          status?: string
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      city_search_cache: {
        Row: {
          created_at: string
          fetched_on: string
          listing_type: string
          listings: NonNullable<Json>
          location_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fetched_on: string
          listing_type: string
          listings?: NonNullable<Json>
          location_key: string
        }
        Update: {
          created_at?: string
          fetched_on?: string
          listing_type?: string
          listings?: NonNullable<Json>
          location_key?: string
        }
        Relationships: []
      }
      client_api_keys: {
        Row: {
          api_key_hash: string
          api_key_prefix: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          key_name: string
          last_used_at: string | null
          organization_id: string
          permissions: Json | null
          rate_limit_per_minute: number | null
        }
        ComputedFields: never
        Insert: {
          api_key_hash: string
          api_key_prefix: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          key_name: string
          last_used_at?: string | null
          organization_id: string
          permissions?: Json | null
          rate_limit_per_minute?: number | null
        }
        Update: {
          api_key_hash?: string
          api_key_prefix?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          key_name?: string
          last_used_at?: string | null
          organization_id?: string
          permissions?: Json | null
          rate_limit_per_minute?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_organizations: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          is_active: boolean | null
          name: string
          notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          is_active?: boolean | null
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      client_users: {
        Row: {
          created_at: string
          id: string
          is_primary: boolean | null
          organization_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_primary?: boolean | null
          organization_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_primary?: boolean | null
          organization_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_users_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_webhooks: {
        Row: {
          created_at: string
          created_by: string | null
          events: Json | null
          failure_count: number | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          name: string
          organization_id: string
          secret_hash: string | null
          webhook_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          events?: Json | null
          failure_count?: number | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          name: string
          organization_id: string
          secret_hash?: string | null
          webhook_url: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          events?: Json | null
          failure_count?: number | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          name?: string
          organization_id?: string
          secret_hash?: string | null
          webhook_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_webhooks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          first_name: string
          followed_up_at: string | null
          id: string
          last_name: string
          message: string
          notes: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          first_name: string
          followed_up_at?: string | null
          id?: string
          last_name: string
          message: string
          notes?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string
          followed_up_at?: string | null
          id?: string
          last_name?: string
          message?: string
          notes?: string | null
          status?: string
        }
        Relationships: []
      }
      contact_suppression: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          reason: string | null
          source: string
          value_normalized: string
          value_type: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          source?: string
          value_normalized: string
          value_type: string
          workspace_id: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          source?: string
          value_normalized?: string
          value_type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_suppression_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_touches: {
        Row: {
          channel: string
          contact_name: string | null
          created_at: string
          id: string
          notes: string | null
          user_id: string
          value_normalized: string
          value_type: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          contact_name?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          user_id: string
          value_normalized: string
          value_type: string
          workspace_id: string
        }
        Update: {
          channel?: string
          contact_name?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          user_id?: string
          value_normalized?: string
          value_type?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_touches_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_logs: {
        Row: {
          call_date: string | null
          call_sid: string | null
          client_id: string
          content: string | null
          created_at: string
          dialed_phone: string | null
          direction: string | null
          duration_seconds: number | null
          follow_up_date: string | null
          id: string
          lead_id: string
          next_step: string | null
          outcome: string | null
          phone_check: string | null
          phone_sources: string[] | null
          recording_url: string | null
          sentiment: string | null
          subject: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          call_date?: string | null
          call_sid?: string | null
          client_id: string
          content?: string | null
          created_at?: string
          dialed_phone?: string | null
          direction?: string | null
          duration_seconds?: number | null
          follow_up_date?: string | null
          id?: string
          lead_id: string
          next_step?: string | null
          outcome?: string | null
          phone_check?: string | null
          phone_sources?: string[] | null
          recording_url?: string | null
          sentiment?: string | null
          subject?: string | null
          type: string
        }
        Update: {
          call_date?: string | null
          call_sid?: string | null
          client_id?: string
          content?: string | null
          created_at?: string
          dialed_phone?: string | null
          direction?: string | null
          duration_seconds?: number | null
          follow_up_date?: string | null
          id?: string
          lead_id?: string
          next_step?: string | null
          outcome?: string | null
          phone_check?: string | null
          phone_sources?: string[] | null
          recording_url?: string | null
          sentiment?: string | null
          subject?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      conversion_events: {
        Row: {
          client_lead_id: string | null
          event_data: Json | null
          event_type: string
          id: string
          lead_id: string | null
          recorded_at: string
          recorded_by: string | null
          value_usd: number | null
        }
        ComputedFields: never
        Insert: {
          client_lead_id?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          lead_id?: string | null
          recorded_at?: string
          recorded_by?: string | null
          value_usd?: number | null
        }
        Update: {
          client_lead_id?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          lead_id?: string | null
          recorded_at?: string
          recorded_by?: string | null
          value_usd?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "conversion_events_client_lead_id_fkey"
            columns: ["client_lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversion_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      crawl_logs: {
        Row: {
          blocked_detected: boolean | null
          blocked_reason: string | null
          completed_at: string | null
          created_at: string
          domain: string
          errors: Json | null
          id: string
          job_id: string
          pages_blocked_count: number | null
          pages_crawled_count: number | null
          pages_error_count: number | null
          started_at: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_detected?: boolean | null
          blocked_reason?: string | null
          completed_at?: string | null
          created_at?: string
          domain: string
          errors?: Json | null
          id?: string
          job_id: string
          pages_blocked_count?: number | null
          pages_crawled_count?: number | null
          pages_error_count?: number | null
          started_at?: string | null
        }
        Update: {
          blocked_detected?: boolean | null
          blocked_reason?: string | null
          completed_at?: string | null
          created_at?: string
          domain?: string
          errors?: Json | null
          id?: string
          job_id?: string
          pages_blocked_count?: number | null
          pages_crawled_count?: number | null
          pages_error_count?: number | null
          started_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "crawl_logs_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      credit_balances: {
        Row: {
          bonus_credits: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bonus_credits?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bonus_credits?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_cost_analysis: {
        Row: {
          calculated_at: string
          calculated_cost_cents: number
          cogs_cost_cents: number
          event_type: string
          id: string
          margin_percent: number
          scenario: string
          sell_price_cents: number
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          calculated_cost_cents: number
          cogs_cost_cents: number
          event_type: string
          id?: string
          margin_percent: number
          scenario?: string
          sell_price_cents: number
        }
        Update: {
          calculated_at?: string
          calculated_cost_cents?: number
          cogs_cost_cents?: number
          event_type?: string
          id?: string
          margin_percent?: number
          scenario?: string
          sell_price_cents?: number
        }
        Relationships: []
      }
      credit_event_config: {
        Row: {
          avg_calls_per_lead: number
          base_credits: number
          cache_ttl_hours: number
          confidence_threshold: number
          created_at: string
          created_by: string | null
          description: string | null
          event_name: string
          event_type: string
          id: string
          is_active: boolean
          max_provider_calls: number
          providers_involved: string[] | null
          success_rate: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          avg_calls_per_lead?: number
          base_credits?: number
          cache_ttl_hours?: number
          confidence_threshold?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_name: string
          event_type: string
          id?: string
          is_active?: boolean
          max_provider_calls?: number
          providers_involved?: string[] | null
          success_rate?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          avg_calls_per_lead?: number
          base_credits?: number
          cache_ttl_hours?: number
          confidence_threshold?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_name?: string
          event_type?: string
          id?: string
          is_active?: boolean
          max_provider_calls?: number
          providers_involved?: string[] | null
          success_rate?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      credit_purchases: {
        Row: {
          amount_paid_cents: number
          created_at: string
          credits_purchased: number
          id: string
          status: string
          stripe_session_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid_cents: number
          created_at?: string
          credits_purchased: number
          id?: string
          status?: string
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount_paid_cents?: number
          created_at?: string
          credits_purchased?: number
          id?: string
          status?: string
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credit_usage: {
        Row: {
          action: string
          created_at: string
          credits_spent: number
          id: string
          reference_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          credits_spent?: number
          id?: string
          reference_id?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          credits_spent?: number
          id?: string
          reference_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      credits_ledger: {
        Row: {
          balance_after: number | null
          created_at: string
          credits: number
          description: string | null
          event_type: string
          id: string
          period_end: string | null
          period_start: string | null
          reference_id: string | null
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after?: number | null
          created_at?: string
          credits: number
          description?: string | null
          event_type: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          reference_id?: string | null
          user_id: string
          workspace_id: string
        }
        Update: {
          balance_after?: number | null
          created_at?: string
          credits?: number
          description?: string | null
          event_type?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          reference_id?: string | null
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credits_ledger_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_integrations: {
        Row: {
          api_key_secret_name: string | null
          auto_sync_enabled: boolean | null
          created_at: string
          created_by: string | null
          crm_type: string
          field_mapping: Json | null
          id: string
          instance_url: string | null
          is_active: boolean | null
          last_sync_at: string | null
          leads_synced_count: number | null
          name: string
          sync_error: string | null
          sync_on_status: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key_secret_name?: string | null
          auto_sync_enabled?: boolean | null
          created_at?: string
          created_by?: string | null
          crm_type: string
          field_mapping?: Json | null
          id?: string
          instance_url?: string | null
          is_active?: boolean | null
          last_sync_at?: string | null
          leads_synced_count?: number | null
          name: string
          sync_error?: string | null
          sync_on_status?: string[] | null
          updated_at?: string
        }
        Update: {
          api_key_secret_name?: string | null
          auto_sync_enabled?: boolean | null
          created_at?: string
          created_by?: string | null
          crm_type?: string
          field_mapping?: Json | null
          id?: string
          instance_url?: string | null
          is_active?: boolean | null
          last_sync_at?: string | null
          leads_synced_count?: number | null
          name?: string
          sync_error?: string | null
          sync_on_status?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      custom_reports: {
        Row: {
          config: NonNullable<Json>
          created_at: string
          description: string | null
          id: string
          is_shared: boolean
          name: string
          report_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          config?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          is_shared?: boolean
          name: string
          report_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: NonNullable<Json>
          created_at?: string
          description?: string | null
          id?: string
          is_shared?: boolean
          name?: string
          report_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      deals: {
        Row: {
          close_date: string | null
          created_at: string
          deal_value: number | null
          id: string
          lead_id: string
          notes: string | null
          position: number
          stage_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          close_date?: string | null
          created_at?: string
          deal_value?: number | null
          id?: string
          lead_id: string
          notes?: string | null
          position?: number
          stage_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          close_date?: string | null
          created_at?: string
          deal_value?: number | null
          id?: string
          lead_id?: string
          notes?: string | null
          position?: number
          stage_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_stage_id_fkey"
            columns: ["stage_id"]
            isOneToOne: false
            referencedRelation: "pipeline_stages"
            referencedColumns: ["id"]
          },
        ]
      }
      digest_subscriptions: {
        Row: {
          created_at: string
          digest_day_of_week: number | null
          digest_frequency: string
          digest_hour: number | null
          email_address: string
          id: string
          include_alerts: boolean | null
          include_job_summary: boolean | null
          include_metrics: boolean | null
          include_new_leads: boolean | null
          is_active: boolean | null
          last_sent_at: string | null
          organization_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          digest_day_of_week?: number | null
          digest_frequency?: string
          digest_hour?: number | null
          email_address: string
          id?: string
          include_alerts?: boolean | null
          include_job_summary?: boolean | null
          include_metrics?: boolean | null
          include_new_leads?: boolean | null
          is_active?: boolean | null
          last_sent_at?: string | null
          organization_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          digest_day_of_week?: number | null
          digest_frequency?: string
          digest_hour?: number | null
          email_address?: string
          id?: string
          include_alerts?: boolean | null
          include_job_summary?: boolean | null
          include_metrics?: boolean | null
          include_new_leads?: boolean | null
          is_active?: boolean | null
          last_sent_at?: string | null
          organization_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "digest_subscriptions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      domain_cache: {
        Row: {
          cache_expires_at: string
          created_at: string
          domain: string
          id: string
          last_scraped_at: string
          lead_id: string | null
          scraped_pages_count: number | null
        }
        ComputedFields: never
        Insert: {
          cache_expires_at: string
          created_at?: string
          domain: string
          id?: string
          last_scraped_at?: string
          lead_id?: string | null
          scraped_pages_count?: number | null
        }
        Update: {
          cache_expires_at?: string
          created_at?: string
          domain?: string
          id?: string
          last_scraped_at?: string
          lead_id?: string | null
          scraped_pages_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "domain_cache_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      dynamic_lists: {
        Row: {
          auto_refresh: boolean
          cached_results: Json | null
          created_at: string
          description: string | null
          filters: NonNullable<Json>
          id: string
          is_active: boolean
          last_refreshed_at: string | null
          name: string
          refresh_frequency: string | null
          result_count: number | null
          search_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auto_refresh?: boolean
          cached_results?: Json | null
          created_at?: string
          description?: string | null
          filters?: NonNullable<Json>
          id?: string
          is_active?: boolean
          last_refreshed_at?: string | null
          name: string
          refresh_frequency?: string | null
          result_count?: number | null
          search_type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_refresh?: boolean
          cached_results?: Json | null
          created_at?: string
          description?: string | null
          filters?: NonNullable<Json>
          id?: string
          is_active?: boolean
          last_refreshed_at?: string | null
          name?: string
          refresh_frequency?: string | null
          result_count?: number | null
          search_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_campaign_steps: {
        Row: {
          body_template: string
          campaign_id: string
          created_at: string
          delay_days: number
          id: string
          step_order: number
          subject_template: string
        }
        ComputedFields: never
        Insert: {
          body_template: string
          campaign_id: string
          created_at?: string
          delay_days?: number
          id?: string
          step_order: number
          subject_template: string
        }
        Update: {
          body_template?: string
          campaign_id?: string
          created_at?: string
          delay_days?: number
          id?: string
          step_order?: number
          subject_template?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_campaign_steps_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      email_campaigns: {
        Row: {
          client_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email_normalized: string
          id: string
          lead_id: string
          token: string
          unsubscribed_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_normalized: string
          id?: string
          lead_id: string
          token?: string
          unsubscribed_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email_normalized?: string
          id?: string
          lead_id?: string
          token?: string
          unsubscribed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_unsubscribe_tokens_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      email_verification_cache: {
        Row: {
          checked_at: string
          email: string
          source: string
          status: string
          sub_status: string | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          email: string
          source?: string
          status: string
          sub_status?: string | null
        }
        Update: {
          checked_at?: string
          email?: string
          source?: string
          status?: string
          sub_status?: string | null
        }
        Relationships: []
      }
      enrichment_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          id: string
          input_data: NonNullable<Json>
          lookup_type: string
          provider: string
          result_data: Json | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at?: string
          id?: string
          input_data: NonNullable<Json>
          lookup_type: string
          provider: string
          result_data?: Json | null
          success: boolean
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          id?: string
          input_data?: NonNullable<Json>
          lookup_type?: string
          provider?: string
          result_data?: Json | null
          success?: boolean
        }
        Relationships: []
      }
      enrichment_credit_usage: {
        Row: {
          created_at: string
          credits_used: number
          id: string
          one_time_credits: number
          period_start: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_used?: number
          id?: string
          one_time_credits?: number
          period_start?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits_used?: number
          id?: string
          one_time_credits?: number
          period_start?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      enrichment_logs: {
        Row: {
          action: string
          cost_usd: number | null
          created_at: string
          credits_used: number | null
          error_message: string | null
          fields_enriched: Json | null
          id: string
          lead_id: string
          provider: Database["public"]["Enums"]["enrichment_provider"]
          request_data: Json | null
          response_data: Json | null
          success: boolean
        }
        ComputedFields: never
        Insert: {
          action: string
          cost_usd?: number | null
          created_at?: string
          credits_used?: number | null
          error_message?: string | null
          fields_enriched?: Json | null
          id?: string
          lead_id: string
          provider: Database["public"]["Enums"]["enrichment_provider"]
          request_data?: Json | null
          response_data?: Json | null
          success: boolean
        }
        Update: {
          action?: string
          cost_usd?: number | null
          created_at?: string
          credits_used?: number | null
          error_message?: string | null
          fields_enriched?: Json | null
          id?: string
          lead_id?: string
          provider?: Database["public"]["Enums"]["enrichment_provider"]
          request_data?: Json | null
          response_data?: Json | null
          success?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "enrichment_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      enrichment_providers_config: {
        Row: {
          api_key_secret_name: string | null
          config: Json | null
          created_at: string
          display_name: string
          id: string
          is_enabled: boolean | null
          provider: Database["public"]["Enums"]["enrichment_provider"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          api_key_secret_name?: string | null
          config?: Json | null
          created_at?: string
          display_name: string
          id?: string
          is_enabled?: boolean | null
          provider: Database["public"]["Enums"]["enrichment_provider"]
          updated_at?: string
        }
        Update: {
          api_key_secret_name?: string | null
          config?: Json | null
          created_at?: string
          display_name?: string
          id?: string
          is_enabled?: boolean | null
          provider?: Database["public"]["Enums"]["enrichment_provider"]
          updated_at?: string
        }
        Relationships: []
      }
      enrichment_rules: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          enrich_company: boolean | null
          enrich_email: boolean | null
          enrich_linkedin: boolean | null
          enrich_phone: boolean | null
          id: string
          is_active: boolean | null
          max_credits_per_lead: number | null
          min_score: number | null
          name: string
          trigger_on: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          enrich_company?: boolean | null
          enrich_email?: boolean | null
          enrich_linkedin?: boolean | null
          enrich_phone?: boolean | null
          id?: string
          is_active?: boolean | null
          max_credits_per_lead?: number | null
          min_score?: number | null
          name: string
          trigger_on?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          enrich_company?: boolean | null
          enrich_email?: boolean | null
          enrich_linkedin?: boolean | null
          enrich_phone?: boolean | null
          id?: string
          is_active?: boolean | null
          max_credits_per_lead?: number | null
          min_score?: number | null
          name?: string
          trigger_on?: string
          updated_at?: string
        }
        Relationships: []
      }
      field_evidence: {
        Row: {
          captured_at: string
          created_at: string
          evidence_snippet: string | null
          evidence_type: Database["public"]["Enums"]["evidence_type"]
          field_name: string
          field_value: string
          id: string
          lead_id: string
          provider_label: string | null
          provider_reference: string | null
          source_url: string | null
          verification_method: string | null
          verification_result: string | null
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          created_at?: string
          evidence_snippet?: string | null
          evidence_type: Database["public"]["Enums"]["evidence_type"]
          field_name: string
          field_value: string
          id?: string
          lead_id: string
          provider_label?: string | null
          provider_reference?: string | null
          source_url?: string | null
          verification_method?: string | null
          verification_result?: string | null
        }
        Update: {
          captured_at?: string
          created_at?: string
          evidence_snippet?: string | null
          evidence_type?: Database["public"]["Enums"]["evidence_type"]
          field_name?: string
          field_value?: string
          id?: string
          lead_id?: string
          provider_label?: string | null
          provider_reference?: string | null
          source_url?: string | null
          verification_method?: string | null
          verification_result?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "field_evidence_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_plan_steps: {
        Row: {
          channel: string
          created_at: string
          day: number
          id: string
          instruction: string | null
          market_report: boolean
          plan_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          day: number
          id?: string
          instruction?: string | null
          market_report?: boolean
          plan_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          day?: number
          id?: string
          instruction?: string | null
          market_report?: boolean
          plan_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "follow_up_plan_steps_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "follow_up_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      follow_up_plans: {
        Row: {
          created_at: string
          id: string
          kind: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      free_search_grants: {
        Row: {
          search_location: string | null
          used_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          search_location?: string | null
          used_at?: string
          user_id: string
        }
        Update: {
          search_location?: string | null
          used_at?: string
          user_id?: string
        }
        Relationships: []
      }
      geocode_cache: {
        Row: {
          address_key: string
          created_at: string
          latitude: number | null
          longitude: number | null
          source: string
        }
        ComputedFields: never
        Insert: {
          address_key: string
          created_at?: string
          latitude?: number | null
          longitude?: number | null
          source: string
        }
        Update: {
          address_key?: string
          created_at?: string
          latitude?: number | null
          longitude?: number | null
          source?: string
        }
        Relationships: []
      }
      gmail_followups: {
        Row: {
          calendar_event_id: string | null
          contact_email: string
          contact_name: string | null
          created_at: string
          deal_id: string | null
          follow_up_at: string | null
          id: string
          lead_id: string | null
          message_id: string
          subject: string | null
          thread_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          calendar_event_id?: string | null
          contact_email: string
          contact_name?: string | null
          created_at?: string
          deal_id?: string | null
          follow_up_at?: string | null
          id?: string
          lead_id?: string | null
          message_id: string
          subject?: string | null
          thread_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          calendar_event_id?: string | null
          contact_email?: string
          contact_name?: string | null
          created_at?: string
          deal_id?: string | null
          follow_up_at?: string | null
          id?: string
          lead_id?: string | null
          message_id?: string
          subject?: string | null
          thread_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gmail_followups_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "realtor_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      intent_signals: {
        Row: {
          confidence_score: number | null
          created_at: string
          detected_at: string
          expires_at: string | null
          id: string
          is_processed: boolean | null
          lead_id: string | null
          signal_data: Json | null
          signal_source: string | null
          signal_type: string
        }
        ComputedFields: never
        Insert: {
          confidence_score?: number | null
          created_at?: string
          detected_at?: string
          expires_at?: string | null
          id?: string
          is_processed?: boolean | null
          lead_id?: string | null
          signal_data?: Json | null
          signal_source?: string | null
          signal_type: string
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          detected_at?: string
          expires_at?: string | null
          id?: string
          is_processed?: boolean | null
          lead_id?: string | null
          signal_data?: Json | null
          signal_source?: string | null
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "intent_signals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      job_queue: {
        Row: {
          attempts: number | null
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          job_type: string
          locked_at: string | null
          locked_by: string | null
          max_attempts: number | null
          next_attempt_at: string | null
          payload: Json | null
          priority: number | null
          reference_id: string
          result: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          job_type: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number | null
          next_attempt_at?: string | null
          payload?: Json | null
          priority?: number | null
          reference_id: string
          result?: Json | null
          status?: string
        }
        Update: {
          attempts?: number | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          job_type?: string
          locked_at?: string | null
          locked_by?: string | null
          max_attempts?: number | null
          next_attempt_at?: string | null
          payload?: Json | null
          priority?: number | null
          reference_id?: string
          result?: Json | null
          status?: string
        }
        Relationships: []
      }
      lead_campaign_enrollments: {
        Row: {
          campaign_id: string
          current_step: number
          enrolled_at: string
          id: string
          last_step_sent_at: string | null
          lead_id: string
          next_send_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          current_step?: number
          enrolled_at?: string
          id?: string
          last_step_sent_at?: string | null
          lead_id: string
          next_send_at?: string | null
          status?: string
        }
        Update: {
          campaign_id?: string
          current_step?: number
          enrolled_at?: string
          id?: string
          last_step_sent_at?: string | null
          lead_id?: string
          next_send_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_campaign_enrollments_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_campaign_enrollments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_duplicates: {
        Row: {
          created_at: string
          duplicate_lead_id: string
          id: string
          match_reason: string
          merged_at: string | null
          primary_lead_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duplicate_lead_id: string
          id?: string
          match_reason: string
          merged_at?: string | null
          primary_lead_id: string
        }
        Update: {
          created_at?: string
          duplicate_lead_id?: string
          id?: string
          match_reason?: string
          merged_at?: string | null
          primary_lead_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_duplicates_duplicate_lead_id_fkey"
            columns: ["duplicate_lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_duplicates_primary_lead_id_fkey"
            columns: ["primary_lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_feedback: {
        Row: {
          created_at: string
          field: string
          id: string
          lead_id: string
          reason: string
          user_id: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field: string
          id?: string
          lead_id: string
          reason: string
          user_id?: string
          value: string
        }
        Update: {
          created_at?: string
          field?: string
          id?: string
          lead_id?: string
          reason?: string
          user_id?: string
          value?: string
        }
        Relationships: []
      }
      lead_follow_ups: {
        Row: {
          channel: string | null
          created_at: string
          done_at: string | null
          draft_body: string | null
          draft_subject: string | null
          due_date: string
          enrollment_id: string | null
          id: string
          lead_id: string
          note: string | null
          step_index: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string | null
          created_at?: string
          done_at?: string | null
          draft_body?: string | null
          draft_subject?: string | null
          due_date: string
          enrollment_id?: string | null
          id?: string
          lead_id: string
          note?: string | null
          step_index?: number | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          channel?: string | null
          created_at?: string
          done_at?: string | null
          draft_body?: string | null
          draft_subject?: string | null
          due_date?: string
          enrollment_id?: string | null
          id?: string
          lead_id?: string
          note?: string | null
          step_index?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_follow_ups_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "lead_plan_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_follow_ups_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_plan_enrollments: {
        Row: {
          created_at: string
          id: string
          lead_id: string
          plan_id: string | null
          plan_name: string
          started_on: string
          status: string
          steps: NonNullable<Json>
          stopped_at: string | null
          stopped_reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lead_id: string
          plan_id?: string | null
          plan_name: string
          started_on: string
          status?: string
          steps: NonNullable<Json>
          stopped_at?: string | null
          stopped_reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lead_id?: string
          plan_id?: string | null
          plan_name?: string
          started_on?: string
          status?: string
          steps?: NonNullable<Json>
          stopped_at?: string | null
          stopped_reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lead_plan_enrollments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lead_plan_enrollments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "follow_up_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_routing_rules: {
        Row: {
          assign_to_org: string | null
          assign_to_user: string | null
          auto_enrich: boolean | null
          created_at: string
          created_by: string | null
          criteria_industry: string[] | null
          criteria_lead_type: string[] | null
          criteria_max_score: number | null
          criteria_min_score: number | null
          criteria_state: string[] | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          priority: number | null
          send_webhook: boolean | null
          updated_at: string
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          assign_to_org?: string | null
          assign_to_user?: string | null
          auto_enrich?: boolean | null
          created_at?: string
          created_by?: string | null
          criteria_industry?: string[] | null
          criteria_lead_type?: string[] | null
          criteria_max_score?: number | null
          criteria_min_score?: number | null
          criteria_state?: string[] | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          priority?: number | null
          send_webhook?: boolean | null
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          assign_to_org?: string | null
          assign_to_user?: string | null
          auto_enrich?: boolean | null
          created_at?: string
          created_by?: string | null
          criteria_industry?: string[] | null
          criteria_lead_type?: string[] | null
          criteria_max_score?: number | null
          criteria_min_score?: number | null
          criteria_state?: string[] | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          priority?: number | null
          send_webhook?: boolean | null
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lead_routing_rules_assign_to_org_fkey"
            columns: ["assign_to_org"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      lead_scoring_config: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          threshold_cold: number | null
          threshold_hot: number | null
          threshold_warm: number | null
          updated_at: string
          weight_company_size_match: number | null
          weight_email_verified: number | null
          weight_has_address: number | null
          weight_has_email: number | null
          weight_has_phone: number | null
          weight_industry_match: number | null
          weight_intent_signal: number | null
          weight_location_match: number | null
          weight_phone_verified: number | null
          weight_recent_activity: number | null
          weight_website_quality: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          threshold_cold?: number | null
          threshold_hot?: number | null
          threshold_warm?: number | null
          updated_at?: string
          weight_company_size_match?: number | null
          weight_email_verified?: number | null
          weight_has_address?: number | null
          weight_has_email?: number | null
          weight_has_phone?: number | null
          weight_industry_match?: number | null
          weight_intent_signal?: number | null
          weight_location_match?: number | null
          weight_phone_verified?: number | null
          weight_recent_activity?: number | null
          weight_website_quality?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          threshold_cold?: number | null
          threshold_hot?: number | null
          threshold_warm?: number | null
          updated_at?: string
          weight_company_size_match?: number | null
          weight_email_verified?: number | null
          weight_has_address?: number | null
          weight_has_email?: number | null
          weight_has_phone?: number | null
          weight_industry_match?: number | null
          weight_intent_signal?: number | null
          weight_location_match?: number | null
          weight_phone_verified?: number | null
          weight_recent_activity?: number | null
          weight_website_quality?: number | null
        }
        Relationships: []
      }
      leads: {
        Row: {
          all_emails: Json | null
          all_phones: Json | null
          appointment_set_at: string | null
          business_name: string
          city: string | null
          client_id: string
          commission_rate: number | null
          company_size: string | null
          contact_name: string | null
          contacted_at: string | null
          converted_at: string | null
          created_at: string
          do_not_contact: boolean
          do_not_contact_at: string | null
          do_not_contact_reason: string | null
          email: string | null
          estimated_commission: number | null
          estimated_revenue: string | null
          id: string
          industry: string | null
          last_verified_at: string | null
          latitude: number | null
          lead_score: number | null
          linkedin_url: string | null
          list_price: number | null
          listing_signed_at: string | null
          listing_status: string | null
          listing_type: string | null
          longitude: number | null
          notes: string | null
          owner_confidence_breakdown: Json | null
          owner_match_source: string | null
          owner_match_status: string | null
          owner_source: string[]
          phone: string | null
          social_profiles: Json | null
          source_url: string | null
          state: string | null
          status: Database["public"]["Enums"]["lead_status"]
          updated_at: string
          voice_consent_at: string | null
          website: string | null
          zip_code: string | null
        }
        ComputedFields: never
        Insert: {
          all_emails?: Json | null
          all_phones?: Json | null
          appointment_set_at?: string | null
          business_name: string
          city?: string | null
          client_id: string
          commission_rate?: number | null
          company_size?: string | null
          contact_name?: string | null
          contacted_at?: string | null
          converted_at?: string | null
          created_at?: string
          do_not_contact?: boolean
          do_not_contact_at?: string | null
          do_not_contact_reason?: string | null
          email?: string | null
          estimated_commission?: number | null
          estimated_revenue?: string | null
          id?: string
          industry?: string | null
          last_verified_at?: string | null
          latitude?: number | null
          lead_score?: number | null
          linkedin_url?: string | null
          list_price?: number | null
          listing_signed_at?: string | null
          listing_status?: string | null
          listing_type?: string | null
          longitude?: number | null
          notes?: string | null
          owner_confidence_breakdown?: Json | null
          owner_match_source?: string | null
          owner_match_status?: string | null
          owner_source?: string[]
          phone?: string | null
          social_profiles?: Json | null
          source_url?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          voice_consent_at?: string | null
          website?: string | null
          zip_code?: string | null
        }
        Update: {
          all_emails?: Json | null
          all_phones?: Json | null
          appointment_set_at?: string | null
          business_name?: string
          city?: string | null
          client_id?: string
          commission_rate?: number | null
          company_size?: string | null
          contact_name?: string | null
          contacted_at?: string | null
          converted_at?: string | null
          created_at?: string
          do_not_contact?: boolean
          do_not_contact_at?: string | null
          do_not_contact_reason?: string | null
          email?: string | null
          estimated_commission?: number | null
          estimated_revenue?: string | null
          id?: string
          industry?: string | null
          last_verified_at?: string | null
          latitude?: number | null
          lead_score?: number | null
          linkedin_url?: string | null
          list_price?: number | null
          listing_signed_at?: string | null
          listing_status?: string | null
          listing_type?: string | null
          longitude?: number | null
          notes?: string | null
          owner_confidence_breakdown?: Json | null
          owner_match_source?: string | null
          owner_match_status?: string | null
          owner_source?: string[]
          phone?: string | null
          social_profiles?: Json | null
          source_url?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["lead_status"]
          updated_at?: string
          voice_consent_at?: string | null
          website?: string | null
          zip_code?: string | null
        }
        Relationships: []
      }
      market_reports: {
        Row: {
          address: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          id: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      message_templates: {
        Row: {
          body: string
          category: string | null
          client_id: string
          created_at: string
          id: string
          is_shared: boolean
          name: string
          subject: string | null
          type: string
          updated_at: string
          usage_count: number
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string | null
          client_id: string
          created_at?: string
          id?: string
          is_shared?: boolean
          name: string
          subject?: string | null
          type: string
          updated_at?: string
          usage_count?: number
        }
        Update: {
          body?: string
          category?: string | null
          client_id?: string
          created_at?: string
          id?: string
          is_shared?: boolean
          name?: string
          subject?: string | null
          type?: string
          updated_at?: string
          usage_count?: number
        }
        Relationships: []
      }
      notification_channels: {
        Row: {
          channel_type: string
          config: Json | null
          created_at: string
          created_by: string | null
          failure_count: number | null
          high_value_lead_score: number | null
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          name: string
          notify_on_daily_summary: boolean | null
          notify_on_high_value_lead: boolean | null
          notify_on_job_complete: boolean | null
          notify_on_job_failure: boolean | null
          updated_at: string
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          channel_type: string
          config?: Json | null
          created_at?: string
          created_by?: string | null
          failure_count?: number | null
          high_value_lead_score?: number | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          name: string
          notify_on_daily_summary?: boolean | null
          notify_on_high_value_lead?: boolean | null
          notify_on_job_complete?: boolean | null
          notify_on_job_failure?: boolean | null
          updated_at?: string
          webhook_url?: string | null
        }
        Update: {
          channel_type?: string
          config?: Json | null
          created_at?: string
          created_by?: string | null
          failure_count?: number | null
          high_value_lead_score?: number | null
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          name?: string
          notify_on_daily_summary?: boolean | null
          notify_on_high_value_lead?: boolean | null
          notify_on_job_complete?: boolean | null
          notify_on_job_failure?: boolean | null
          updated_at?: string
          webhook_url?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          category: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string | null
          metadata: Json | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          category?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          metadata?: Json | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          category?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string | null
          metadata?: Json | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      owner_alert_seen: {
        Row: {
          alert_id: string
          external_id: string
          seen_at: string
        }
        ComputedFields: never
        Insert: {
          alert_id: string
          external_id: string
          seen_at?: string
        }
        Update: {
          alert_id?: string
          external_id?: string
          seen_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "owner_alert_seen_alert_id_fkey"
            columns: ["alert_id"]
            isOneToOne: false
            referencedRelation: "owner_search_alerts"
            referencedColumns: ["id"]
          },
        ]
      }
      owner_contact_lookups: {
        Row: {
          completed_at: string | null
          created_at: string
          credits_charged: number
          email_found: boolean
          error_code: string | null
          free_lookup_used: boolean
          id: string
          listing_id: string
          phone_found: boolean
          provider_response: Json | null
          provider_used: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          credits_charged?: number
          email_found?: boolean
          error_code?: string | null
          free_lookup_used?: boolean
          id?: string
          listing_id: string
          phone_found?: boolean
          provider_response?: Json | null
          provider_used?: string | null
          status?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          credits_charged?: number
          email_found?: boolean
          error_code?: string | null
          free_lookup_used?: boolean
          id?: string
          listing_id?: string
          phone_found?: boolean
          provider_response?: Json | null
          provider_used?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      owner_lookup_unlimited_users: {
        Row: {
          created_at: string
          note: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      owner_provider_cache: {
        Row: {
          cache_key: string
          expires_at: string
          provider: string
          response: Json | null
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          expires_at: string
          provider: string
          response?: Json | null
        }
        Update: {
          cache_key?: string
          expires_at?: string
          provider?: string
          response?: Json | null
        }
        Relationships: []
      }
      owner_provider_settings: {
        Row: {
          advanced_cost: number
          daily_cap: number
          provider: string
          standard_cost: number
        }
        ComputedFields: never
        Insert: {
          advanced_cost?: number
          daily_cap?: number
          provider: string
          standard_cost?: number
        }
        Update: {
          advanced_cost?: number
          daily_cap?: number
          provider?: string
          standard_cost?: number
        }
        Relationships: []
      }
      owner_search_alerts: {
        Row: {
          baseline_done: boolean
          created_at: string
          id: string
          is_active: boolean
          last_run_date: string | null
          last_sent_at: string | null
          listing_type: string
          location: string
          match_level: string
          timezone: string
          unsubscribe_token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          baseline_done?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          last_run_date?: string | null
          last_sent_at?: string | null
          listing_type?: string
          location: string
          match_level?: string
          timezone?: string
          unsubscribe_token?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          baseline_done?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          last_run_date?: string | null
          last_sent_at?: string | null
          listing_type?: string
          location?: string
          match_level?: string
          timezone?: string
          unsubscribe_token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      owner_search_results: {
        Row: {
          created_at: string
          external_id: string
          id: string
          listing_data: NonNullable<Json>
          listing_kind: string | null
          search_location: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_id: string
          id?: string
          listing_data?: NonNullable<Json>
          listing_kind?: string | null
          search_location: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          external_id?: string
          id?: string
          listing_data?: NonNullable<Json>
          listing_kind?: string | null
          search_location?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      performance_metrics: {
        Row: {
          endpoint: string | null
          id: string
          metric_type: string
          operation: string | null
          period_end: string | null
          period_start: string | null
          recorded_at: string
          value_json: Json | null
          value_numeric: number | null
        }
        ComputedFields: never
        Insert: {
          endpoint?: string | null
          id?: string
          metric_type: string
          operation?: string | null
          period_end?: string | null
          period_start?: string | null
          recorded_at?: string
          value_json?: Json | null
          value_numeric?: number | null
        }
        Update: {
          endpoint?: string | null
          id?: string
          metric_type?: string
          operation?: string | null
          period_end?: string | null
          period_start?: string | null
          recorded_at?: string
          value_json?: Json | null
          value_numeric?: number | null
        }
        Relationships: []
      }
      persona_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: NonNullable<Json>
          persona_goals: string[]
          persona_role: string | null
          user_id: string
          weight: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          persona_goals?: string[]
          persona_role?: string | null
          user_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          persona_goals?: string[]
          persona_role?: string | null
          user_id?: string
          weight?: number
        }
        Relationships: []
      }
      phone_compliance_access: {
        Row: {
          phone: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          phone: string
          user_id: string
        }
        Update: {
          phone?: string
          user_id?: string
        }
        Relationships: []
      }
      phone_compliance_checks: {
        Row: {
          checked_at: string
          line_type: string | null
          on_national_dnc: boolean | null
          phone: string
          source: string
          tcpa_litigator: boolean | null
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          line_type?: string | null
          on_national_dnc?: boolean | null
          phone: string
          source?: string
          tcpa_litigator?: boolean | null
        }
        Update: {
          checked_at?: string
          line_type?: string | null
          on_national_dnc?: boolean | null
          phone?: string
          source?: string
          tcpa_litigator?: boolean | null
        }
        Relationships: []
      }
      pipeline_stages: {
        Row: {
          color: string
          created_at: string
          id: string
          is_loss: boolean
          is_win: boolean
          name: string
          position: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_loss?: boolean
          is_win?: boolean
          name: string
          position?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_loss?: boolean
          is_win?: boolean
          name?: string
          position?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plan_limits: {
        Row: {
          confidence_stop_threshold: number
          created_at: string
          id: string
          max_concurrent_jobs: number
          max_pages_per_domain: number
          max_provider_calls_per_lead: number
          max_targets_per_job: number
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          confidence_stop_threshold?: number
          created_at?: string
          id?: string
          max_concurrent_jobs?: number
          max_pages_per_domain?: number
          max_provider_calls_per_lead?: number
          max_targets_per_job?: number
          tier: string
          updated_at?: string
        }
        Update: {
          confidence_stop_threshold?: number
          created_at?: string
          id?: string
          max_concurrent_jobs?: number
          max_pages_per_domain?: number
          max_provider_calls_per_lead?: number
          max_targets_per_job?: number
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      pricing_settings: {
        Row: {
          ai_messages_per_seat: number | null
          created_at: string
          credits: number | null
          is_active: boolean
          label: string
          metadata: NonNullable<Json>
          monthly_credits_per_seat: number | null
          price_cents: number | null
          saved_search_limit: number | null
          setting_key: string
          setting_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ai_messages_per_seat?: number | null
          created_at?: string
          credits?: number | null
          is_active?: boolean
          label: string
          metadata?: NonNullable<Json>
          monthly_credits_per_seat?: number | null
          price_cents?: number | null
          saved_search_limit?: number | null
          setting_key: string
          setting_type: string
          updated_at?: string
        }
        Update: {
          ai_messages_per_seat?: number | null
          created_at?: string
          credits?: number | null
          is_active?: boolean
          label?: string
          metadata?: NonNullable<Json>
          monthly_credits_per_seat?: number | null
          price_cents?: number | null
          saved_search_limit?: number | null
          setting_key?: string
          setting_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          agent_photo_path: string | null
          avatar_url: string | null
          booking_url: string | null
          brokerage: string | null
          communication_compliance_accepted_at: string | null
          company_name: string | null
          created_at: string
          daily_contact_goal: number
          daily_followup_goal: number
          default_commission_rate: number
          elevenlabs_agent_id: string | null
          email: string
          first_name: string | null
          home_market: string | null
          id: string
          industry: string | null
          last_name: string | null
          mailing_address: string | null
          map_view: Json | null
          persona_completed_at: string | null
          persona_goals: string[]
          persona_role: string | null
          phone: string | null
          prospecting_role: string | null
          role_title: string | null
          sender_email: string | null
          signup_source: Json | null
          streak_counts_weekends: boolean
          timezone: string | null
          twilio_phone_number: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_photo_path?: string | null
          avatar_url?: string | null
          booking_url?: string | null
          brokerage?: string | null
          communication_compliance_accepted_at?: string | null
          company_name?: string | null
          created_at?: string
          daily_contact_goal?: number
          daily_followup_goal?: number
          default_commission_rate?: number
          elevenlabs_agent_id?: string | null
          email: string
          first_name?: string | null
          home_market?: string | null
          id?: string
          industry?: string | null
          last_name?: string | null
          mailing_address?: string | null
          map_view?: Json | null
          persona_completed_at?: string | null
          persona_goals?: string[]
          persona_role?: string | null
          phone?: string | null
          prospecting_role?: string | null
          role_title?: string | null
          sender_email?: string | null
          signup_source?: Json | null
          streak_counts_weekends?: boolean
          timezone?: string | null
          twilio_phone_number?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_photo_path?: string | null
          avatar_url?: string | null
          booking_url?: string | null
          brokerage?: string | null
          communication_compliance_accepted_at?: string | null
          company_name?: string | null
          created_at?: string
          daily_contact_goal?: number
          daily_followup_goal?: number
          default_commission_rate?: number
          elevenlabs_agent_id?: string | null
          email?: string
          first_name?: string | null
          home_market?: string | null
          id?: string
          industry?: string | null
          last_name?: string | null
          mailing_address?: string | null
          map_view?: Json | null
          persona_completed_at?: string | null
          persona_goals?: string[]
          persona_role?: string | null
          phone?: string | null
          prospecting_role?: string | null
          role_title?: string | null
          sender_email?: string | null
          signup_source?: Json | null
          streak_counts_weekends?: boolean
          timezone?: string | null
          twilio_phone_number?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      property_estimates: {
        Row: {
          address_key: string
          comparables: Json | null
          days_on_market: number | null
          estimate: number | null
          fetched_at: string
          kind: string
          listed_date: string | null
          photos: NonNullable<Json>
          price_history: NonNullable<Json>
          range_high: number | null
          range_low: number | null
        }
        ComputedFields: never
        Insert: {
          address_key: string
          comparables?: Json | null
          days_on_market?: number | null
          estimate?: number | null
          fetched_at?: string
          kind: string
          listed_date?: string | null
          photos?: NonNullable<Json>
          price_history?: NonNullable<Json>
          range_high?: number | null
          range_low?: number | null
        }
        Update: {
          address_key?: string
          comparables?: Json | null
          days_on_market?: number | null
          estimate?: number | null
          fetched_at?: string
          kind?: string
          listed_date?: string | null
          photos?: NonNullable<Json>
          price_history?: NonNullable<Json>
          range_high?: number | null
          range_low?: number | null
        }
        Relationships: []
      }
      provider_pricing_config: {
        Row: {
          api_name: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          notes: string | null
          provider_name: string
          unit_cost_cents: number
          unit_type: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          api_name: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          provider_name: string
          unit_cost_cents?: number
          unit_type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_name?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          provider_name?: string
          unit_cost_cents?: number
          unit_type?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      provider_usage: {
        Row: {
          cached: boolean
          cost_estimate: number
          created_at: string
          duration_ms: number | null
          endpoint: string
          error_kind: string | null
          id: string
          lead_id: string | null
          outcome: string | null
          provider: string
          status: string
        }
        ComputedFields: never
        Insert: {
          cached?: boolean
          cost_estimate?: number
          created_at?: string
          duration_ms?: number | null
          endpoint: string
          error_kind?: string | null
          id?: string
          lead_id?: string | null
          outcome?: string | null
          provider: string
          status?: string
        }
        Update: {
          cached?: boolean
          cost_estimate?: number
          created_at?: string
          duration_ms?: number | null
          endpoint?: string
          error_kind?: string | null
          id?: string
          lead_id?: string | null
          outcome?: string | null
          provider?: string
          status?: string
        }
        Relationships: []
      }
      realtor_deal_events: {
        Row: {
          body: string | null
          calendar_event_id: string | null
          calendar_synced_at: string | null
          completed_at: string | null
          created_at: string
          deal_id: string
          id: string
          kind: string
          notes: string | null
          outcome: string | null
          outcome_at: string | null
          scheduled_at: string | null
          signal_key: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          calendar_event_id?: string | null
          calendar_synced_at?: string | null
          completed_at?: string | null
          created_at?: string
          deal_id: string
          id?: string
          kind?: string
          notes?: string | null
          outcome?: string | null
          outcome_at?: string | null
          scheduled_at?: string | null
          signal_key?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string | null
          calendar_event_id?: string | null
          calendar_synced_at?: string | null
          completed_at?: string | null
          created_at?: string
          deal_id?: string
          id?: string
          kind?: string
          notes?: string | null
          outcome?: string | null
          outcome_at?: string | null
          scheduled_at?: string | null
          signal_key?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "realtor_deal_events_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "realtor_deals"
            referencedColumns: ["id"]
          },
        ]
      }
      realtor_deals: {
        Row: {
          anniversary_event_id: string | null
          calendar_synced_at: string | null
          checkin_event_id: string | null
          checklist: NonNullable<Json>
          client_email: string | null
          client_name: string
          client_phone: string | null
          closed_at: string | null
          commission_flat: number | null
          commission_pct: number | null
          created_at: string
          deal_type: string
          deal_value: number | null
          follow_up_at: string | null
          id: string
          lead_id: string | null
          lease_end_date: string | null
          notes: string | null
          property_address: string | null
          referral_requested_at: string | null
          source: string | null
          stage: string
          stage_changed_at: string | null
          timeline_date: string | null
          tour_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          anniversary_event_id?: string | null
          calendar_synced_at?: string | null
          checkin_event_id?: string | null
          checklist?: NonNullable<Json>
          client_email?: string | null
          client_name: string
          client_phone?: string | null
          closed_at?: string | null
          commission_flat?: number | null
          commission_pct?: number | null
          created_at?: string
          deal_type?: string
          deal_value?: number | null
          follow_up_at?: string | null
          id?: string
          lead_id?: string | null
          lease_end_date?: string | null
          notes?: string | null
          property_address?: string | null
          referral_requested_at?: string | null
          source?: string | null
          stage?: string
          stage_changed_at?: string | null
          timeline_date?: string | null
          tour_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          anniversary_event_id?: string | null
          calendar_synced_at?: string | null
          checkin_event_id?: string | null
          checklist?: NonNullable<Json>
          client_email?: string | null
          client_name?: string
          client_phone?: string | null
          closed_at?: string | null
          commission_flat?: number | null
          commission_pct?: number | null
          created_at?: string
          deal_type?: string
          deal_value?: number | null
          follow_up_at?: string | null
          id?: string
          lead_id?: string | null
          lease_end_date?: string | null
          notes?: string | null
          property_address?: string | null
          referral_requested_at?: string | null
          source?: string | null
          stage?: string
          stage_changed_at?: string | null
          timeline_date?: string | null
          tour_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "realtor_deals_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          created_at: string
          description: string | null
          filters: NonNullable<Json>
          id: string
          is_default: boolean | null
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          filters?: NonNullable<Json>
          id?: string
          is_default?: boolean | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          filters?: NonNullable<Json>
          id?: string
          is_default?: boolean | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scheduled_messages: {
        Row: {
          body: string
          client_id: string
          created_at: string
          error_message: string | null
          id: string
          lead_id: string
          scheduled_for: string
          sent_at: string | null
          status: string
          subject: string | null
          type: string
        }
        ComputedFields: never
        Insert: {
          body: string
          client_id: string
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
          subject?: string | null
          type: string
        }
        Update: {
          body?: string
          client_id?: string
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          subject?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_messages_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_scrape_jobs: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          input_method: string | null
          is_active: boolean | null
          last_run_at: string | null
          last_run_job_id: string | null
          max_results: number | null
          name: string
          next_run_at: string | null
          run_count: number | null
          schedule_day_of_month: number | null
          schedule_day_of_week: number | null
          schedule_hour: number | null
          schedule_type: string
          schema_template_id: string | null
          search_location: string | null
          search_query: string | null
          target_urls: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          input_method?: string | null
          is_active?: boolean | null
          last_run_at?: string | null
          last_run_job_id?: string | null
          max_results?: number | null
          name: string
          next_run_at?: string | null
          run_count?: number | null
          schedule_day_of_month?: number | null
          schedule_day_of_week?: number | null
          schedule_hour?: number | null
          schedule_type?: string
          schema_template_id?: string | null
          search_location?: string | null
          search_query?: string | null
          target_urls?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          input_method?: string | null
          is_active?: boolean | null
          last_run_at?: string | null
          last_run_job_id?: string | null
          max_results?: number | null
          name?: string
          next_run_at?: string | null
          run_count?: number | null
          schedule_day_of_month?: number | null
          schedule_day_of_week?: number | null
          schedule_hour?: number | null
          schedule_type?: string
          schema_template_id?: string | null
          search_location?: string | null
          search_query?: string | null
          target_urls?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_scrape_jobs_last_run_job_id_fkey"
            columns: ["last_run_job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_scrape_jobs_schema_template_id_fkey"
            columns: ["schema_template_id"]
            isOneToOne: false
            referencedRelation: "schema_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      schema_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          fields: NonNullable<Json>
          id: string
          is_default: boolean | null
          name: string
          niche: string
          target_contact_role: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          fields?: NonNullable<Json>
          id?: string
          is_default?: boolean | null
          name: string
          niche: string
          target_contact_role?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          fields?: NonNullable<Json>
          id?: string
          is_default?: boolean | null
          name?: string
          niche?: string
          target_contact_role?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      scrape_jobs: {
        Row: {
          batch_size: number | null
          budget_exceeded: boolean | null
          checkpoint_index: number | null
          completed_at: string | null
          completed_targets: number | null
          created_at: string
          created_by: string | null
          current_cost_usd: number | null
          description: string | null
          estimated_credits: number | null
          failed_targets: number | null
          id: string
          input_method: string | null
          job_budget_usd: number | null
          last_checkpoint_at: string | null
          max_enrichment_calls_per_domain: number | null
          max_pages_per_domain: number | null
          max_verification_calls_per_lead: number | null
          name: string
          request_delay_ms: number | null
          respect_robots_txt: boolean | null
          schema_template_id: string | null
          started_at: string | null
          status: Database["public"]["Enums"]["scrape_job_status"]
          target_contact_role: string | null
          target_urls: NonNullable<Json>
          total_targets: number | null
          updated_at: string
          use_playwright_fallback: boolean | null
        }
        ComputedFields: never
        Insert: {
          batch_size?: number | null
          budget_exceeded?: boolean | null
          checkpoint_index?: number | null
          completed_at?: string | null
          completed_targets?: number | null
          created_at?: string
          created_by?: string | null
          current_cost_usd?: number | null
          description?: string | null
          estimated_credits?: number | null
          failed_targets?: number | null
          id?: string
          input_method?: string | null
          job_budget_usd?: number | null
          last_checkpoint_at?: string | null
          max_enrichment_calls_per_domain?: number | null
          max_pages_per_domain?: number | null
          max_verification_calls_per_lead?: number | null
          name: string
          request_delay_ms?: number | null
          respect_robots_txt?: boolean | null
          schema_template_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["scrape_job_status"]
          target_contact_role?: string | null
          target_urls?: NonNullable<Json>
          total_targets?: number | null
          updated_at?: string
          use_playwright_fallback?: boolean | null
        }
        Update: {
          batch_size?: number | null
          budget_exceeded?: boolean | null
          checkpoint_index?: number | null
          completed_at?: string | null
          completed_targets?: number | null
          created_at?: string
          created_by?: string | null
          current_cost_usd?: number | null
          description?: string | null
          estimated_credits?: number | null
          failed_targets?: number | null
          id?: string
          input_method?: string | null
          job_budget_usd?: number | null
          last_checkpoint_at?: string | null
          max_enrichment_calls_per_domain?: number | null
          max_pages_per_domain?: number | null
          max_verification_calls_per_lead?: number | null
          name?: string
          request_delay_ms?: number | null
          respect_robots_txt?: boolean | null
          schema_template_id?: string | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["scrape_job_status"]
          target_contact_role?: string | null
          target_urls?: NonNullable<Json>
          total_targets?: number | null
          updated_at?: string
          use_playwright_fallback?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "scrape_jobs_schema_template_id_fkey"
            columns: ["schema_template_id"]
            isOneToOne: false
            referencedRelation: "schema_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      scraped_leads: {
        Row: {
          address: string | null
          address_evidence_snippet: string | null
          address_evidence_type: string | null
          address_source_url: string | null
          ai_insights: string | null
          all_emails: Json | null
          all_phones: Json | null
          assigned_at: string | null
          assigned_by: string | null
          assigned_to_org: string | null
          best_contact_selection_reason: string | null
          best_contact_title: string | null
          best_email: string | null
          best_phone: string | null
          confidence_score: number | null
          contact_form_source_url: string | null
          contact_form_url: string | null
          created_at: string
          deed_owner_name: string | null
          domain: string
          email_evidence_snippet: string | null
          email_evidence_type: string | null
          email_source_url: string | null
          email_validation_notes: string | null
          email_validation_status:
            | Database["public"]["Enums"]["validation_status"]
            | null
          email_verification_method: string | null
          email_verification_result: Json | null
          email_verified_at: string | null
          enrichment_data: Json | null
          enrichment_providers_used: Json | null
          full_name: string | null
          id: string
          intent_signals_count: number | null
          is_suppressed: boolean | null
          job_id: string | null
          last_verified_at: string | null
          latest_intent_signal: string | null
          lead_score: number | null
          lead_type: string | null
          linkedin_search_url: string | null
          listing_contact_name: string | null
          listing_status: string | null
          name_evidence_snippet: string | null
          name_evidence_type: string | null
          name_source_url: string | null
          owner_confidence_breakdown: Json | null
          owner_entity_name: string | null
          owner_match_source: string | null
          owner_match_status: string | null
          owner_source: string[]
          phone_evidence_snippet: string | null
          phone_evidence_type: string | null
          phone_line_type: string | null
          phone_source_url: string | null
          phone_validation_notes: string | null
          phone_validation_status:
            | Database["public"]["Enums"]["validation_status"]
            | null
          phone_verification_method: string | null
          phone_verification_result: Json | null
          phone_verified_at: string | null
          priority: string | null
          qc_flag: string | null
          qc_notes: string | null
          recommended_action: string | null
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          schema_data: Json | null
          schema_evidence: Json | null
          schema_template_id: string | null
          score_breakdown: Json | null
          scraped_at: string | null
          source_type: string | null
          source_url: string | null
          status: Database["public"]["Enums"]["scraped_lead_status"]
          suppression_reason: string | null
          tags: string[] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          address_evidence_snippet?: string | null
          address_evidence_type?: string | null
          address_source_url?: string | null
          ai_insights?: string | null
          all_emails?: Json | null
          all_phones?: Json | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to_org?: string | null
          best_contact_selection_reason?: string | null
          best_contact_title?: string | null
          best_email?: string | null
          best_phone?: string | null
          confidence_score?: number | null
          contact_form_source_url?: string | null
          contact_form_url?: string | null
          created_at?: string
          deed_owner_name?: string | null
          domain: string
          email_evidence_snippet?: string | null
          email_evidence_type?: string | null
          email_source_url?: string | null
          email_validation_notes?: string | null
          email_validation_status?:
            | Database["public"]["Enums"]["validation_status"]
            | null
          email_verification_method?: string | null
          email_verification_result?: Json | null
          email_verified_at?: string | null
          enrichment_data?: Json | null
          enrichment_providers_used?: Json | null
          full_name?: string | null
          id?: string
          intent_signals_count?: number | null
          is_suppressed?: boolean | null
          job_id?: string | null
          last_verified_at?: string | null
          latest_intent_signal?: string | null
          lead_score?: number | null
          lead_type?: string | null
          linkedin_search_url?: string | null
          listing_contact_name?: string | null
          listing_status?: string | null
          name_evidence_snippet?: string | null
          name_evidence_type?: string | null
          name_source_url?: string | null
          owner_confidence_breakdown?: Json | null
          owner_entity_name?: string | null
          owner_match_source?: string | null
          owner_match_status?: string | null
          owner_source?: string[]
          phone_evidence_snippet?: string | null
          phone_evidence_type?: string | null
          phone_line_type?: string | null
          phone_source_url?: string | null
          phone_validation_notes?: string | null
          phone_validation_status?:
            | Database["public"]["Enums"]["validation_status"]
            | null
          phone_verification_method?: string | null
          phone_verification_result?: Json | null
          phone_verified_at?: string | null
          priority?: string | null
          qc_flag?: string | null
          qc_notes?: string | null
          recommended_action?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          schema_data?: Json | null
          schema_evidence?: Json | null
          schema_template_id?: string | null
          score_breakdown?: Json | null
          scraped_at?: string | null
          source_type?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["scraped_lead_status"]
          suppression_reason?: string | null
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          address_evidence_snippet?: string | null
          address_evidence_type?: string | null
          address_source_url?: string | null
          ai_insights?: string | null
          all_emails?: Json | null
          all_phones?: Json | null
          assigned_at?: string | null
          assigned_by?: string | null
          assigned_to_org?: string | null
          best_contact_selection_reason?: string | null
          best_contact_title?: string | null
          best_email?: string | null
          best_phone?: string | null
          confidence_score?: number | null
          contact_form_source_url?: string | null
          contact_form_url?: string | null
          created_at?: string
          deed_owner_name?: string | null
          domain?: string
          email_evidence_snippet?: string | null
          email_evidence_type?: string | null
          email_source_url?: string | null
          email_validation_notes?: string | null
          email_validation_status?:
            | Database["public"]["Enums"]["validation_status"]
            | null
          email_verification_method?: string | null
          email_verification_result?: Json | null
          email_verified_at?: string | null
          enrichment_data?: Json | null
          enrichment_providers_used?: Json | null
          full_name?: string | null
          id?: string
          intent_signals_count?: number | null
          is_suppressed?: boolean | null
          job_id?: string | null
          last_verified_at?: string | null
          latest_intent_signal?: string | null
          lead_score?: number | null
          lead_type?: string | null
          linkedin_search_url?: string | null
          listing_contact_name?: string | null
          listing_status?: string | null
          name_evidence_snippet?: string | null
          name_evidence_type?: string | null
          name_source_url?: string | null
          owner_confidence_breakdown?: Json | null
          owner_entity_name?: string | null
          owner_match_source?: string | null
          owner_match_status?: string | null
          owner_source?: string[]
          phone_evidence_snippet?: string | null
          phone_evidence_type?: string | null
          phone_line_type?: string | null
          phone_source_url?: string | null
          phone_validation_notes?: string | null
          phone_validation_status?:
            | Database["public"]["Enums"]["validation_status"]
            | null
          phone_verification_method?: string | null
          phone_verification_result?: Json | null
          phone_verified_at?: string | null
          priority?: string | null
          qc_flag?: string | null
          qc_notes?: string | null
          recommended_action?: string | null
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          schema_data?: Json | null
          schema_evidence?: Json | null
          schema_template_id?: string | null
          score_breakdown?: Json | null
          scraped_at?: string | null
          source_type?: string | null
          source_url?: string | null
          status?: Database["public"]["Enums"]["scraped_lead_status"]
          suppression_reason?: string | null
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scraped_leads_assigned_to_org_fkey"
            columns: ["assigned_to_org"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scraped_leads_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scraped_leads_schema_template_id_fkey"
            columns: ["schema_template_id"]
            isOneToOne: false
            referencedRelation: "schema_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      scraped_pages: {
        Row: {
          blocked_reason: string | null
          created_at: string
          domain: string
          error_message: string | null
          extracted_signals: Json | null
          html_content: string | null
          http_status: number | null
          id: string
          job_id: string
          markdown_content: string | null
          page_type: string | null
          processing_time_ms: number | null
          scraped_at: string | null
          status: Database["public"]["Enums"]["scraped_page_status"]
          url: string
        }
        ComputedFields: never
        Insert: {
          blocked_reason?: string | null
          created_at?: string
          domain: string
          error_message?: string | null
          extracted_signals?: Json | null
          html_content?: string | null
          http_status?: number | null
          id?: string
          job_id: string
          markdown_content?: string | null
          page_type?: string | null
          processing_time_ms?: number | null
          scraped_at?: string | null
          status?: Database["public"]["Enums"]["scraped_page_status"]
          url: string
        }
        Update: {
          blocked_reason?: string | null
          created_at?: string
          domain?: string
          error_message?: string | null
          extracted_signals?: Json | null
          html_content?: string | null
          http_status?: number | null
          id?: string
          job_id?: string
          markdown_content?: string | null
          page_type?: string | null
          processing_time_ms?: number | null
          scraped_at?: string | null
          status?: Database["public"]["Enums"]["scraped_page_status"]
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "scraped_pages_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "scrape_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      scraper_locks: {
        Row: {
          expires_at: string
          id: string
          lock_key: string
          lock_type: string
          locked_at: string
          locked_by: string | null
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          id?: string
          lock_key: string
          lock_type: string
          locked_at?: string
          locked_by?: string | null
        }
        Update: {
          expires_at?: string
          id?: string
          lock_key?: string
          lock_type?: string
          locked_at?: string
          locked_by?: string | null
        }
        Relationships: []
      }
      scraper_stats: {
        Row: {
          avg_processing_time_ms: number | null
          id: string
          jobs_completed: number | null
          jobs_failed: number | null
          period_end: string
          period_start: string
          recorded_at: string
          targets_failed: number | null
          targets_processed: number | null
          targets_success: number | null
        }
        ComputedFields: never
        Insert: {
          avg_processing_time_ms?: number | null
          id?: string
          jobs_completed?: number | null
          jobs_failed?: number | null
          period_end: string
          period_start: string
          recorded_at?: string
          targets_failed?: number | null
          targets_processed?: number | null
          targets_success?: number | null
        }
        Update: {
          avg_processing_time_ms?: number | null
          id?: string
          jobs_completed?: number | null
          jobs_failed?: number | null
          period_end?: string
          period_start?: string
          recorded_at?: string
          targets_failed?: number | null
          targets_processed?: number | null
          targets_success?: number | null
        }
        Relationships: []
      }
      search_credits: {
        Row: {
          created_at: string
          free_searches_used: number
          id: string
          purchased_credits: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_searches_used?: number
          id?: string
          purchased_credits?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          free_searches_used?: number
          id?: string
          purchased_credits?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sequence_enrollments: {
        Row: {
          completed_at: string | null
          current_step: number
          enrolled_at: string
          id: string
          last_step_at: string | null
          lead_id: string
          next_step_at: string | null
          sequence_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          current_step?: number
          enrolled_at?: string
          id?: string
          last_step_at?: string | null
          lead_id: string
          next_step_at?: string | null
          sequence_id: string
          status?: string
        }
        Update: {
          completed_at?: string | null
          current_step?: number
          enrolled_at?: string
          id?: string
          last_step_at?: string | null
          lead_id?: string
          next_step_at?: string | null
          sequence_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "sequence_enrollments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sequence_enrollments_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      sequence_steps: {
        Row: {
          body: string
          channel: string
          created_at: string
          delay_days: number
          id: string
          sequence_id: string
          step_order: number
          subject: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          channel?: string
          created_at?: string
          delay_days?: number
          id?: string
          sequence_id: string
          step_order?: number
          subject?: string | null
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          delay_days?: number
          id?: string
          sequence_id?: string
          step_order?: number
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sequence_steps_sequence_id_fkey"
            columns: ["sequence_id"]
            isOneToOne: false
            referencedRelation: "sequences"
            referencedColumns: ["id"]
          },
        ]
      }
      sequences: {
        Row: {
          channels: string[] | null
          created_at: string
          description: string | null
          goal: string | null
          id: string
          name: string
          status: string
          tone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channels?: string[] | null
          created_at?: string
          description?: string | null
          goal?: string | null
          id?: string
          name: string
          status?: string
          tone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          channels?: string[] | null
          created_at?: string
          description?: string | null
          goal?: string | null
          id?: string
          name?: string
          status?: string
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      signal_subscriptions: {
        Row: {
          config: Json | null
          created_at: string
          folder: string | null
          frequency: string
          id: string
          is_active: boolean
          monthly_matches: number
          name: string
          notify_email: boolean
          notify_in_app: boolean
          signal_type: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          config?: Json | null
          created_at?: string
          folder?: string | null
          frequency?: string
          id?: string
          is_active?: boolean
          monthly_matches?: number
          name: string
          notify_email?: boolean
          notify_in_app?: boolean
          signal_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: Json | null
          created_at?: string
          folder?: string | null
          frequency?: string
          id?: string
          is_active?: boolean
          monthly_matches?: number
          name?: string
          notify_email?: boolean
          notify_in_app?: boolean
          signal_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      signup_welcome_emails: {
        Row: {
          created_at: string
          error_message: string | null
          http_status: number | null
          provider_id: string | null
          sent_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          http_status?: number | null
          provider_id?: string | null
          sent_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          http_status?: number | null
          provider_id?: string | null
          sent_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      source_analytics: {
        Row: {
          avg_confidence_score: number | null
          avg_lead_score: number | null
          cost_per_conversion: number | null
          cost_per_lead: number | null
          created_at: string
          id: string
          leads_assigned: number | null
          leads_converted: number | null
          leads_enriched: number | null
          leads_generated: number | null
          leads_verified: number | null
          period_end: string
          period_start: string
          source_identifier: string | null
          source_type: string
          total_cost_usd: number | null
        }
        ComputedFields: never
        Insert: {
          avg_confidence_score?: number | null
          avg_lead_score?: number | null
          cost_per_conversion?: number | null
          cost_per_lead?: number | null
          created_at?: string
          id?: string
          leads_assigned?: number | null
          leads_converted?: number | null
          leads_enriched?: number | null
          leads_generated?: number | null
          leads_verified?: number | null
          period_end: string
          period_start: string
          source_identifier?: string | null
          source_type: string
          total_cost_usd?: number | null
        }
        Update: {
          avg_confidence_score?: number | null
          avg_lead_score?: number | null
          cost_per_conversion?: number | null
          cost_per_lead?: number | null
          created_at?: string
          id?: string
          leads_assigned?: number | null
          leads_converted?: number | null
          leads_enriched?: number | null
          leads_generated?: number | null
          leads_verified?: number | null
          period_end?: string
          period_start?: string
          source_identifier?: string | null
          source_type?: string
          total_cost_usd?: number | null
        }
        Relationships: []
      }
      spend_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          alert_type: string
          created_at: string
          id: string
          is_acknowledged: boolean
          message: string
          metadata: Json | null
          severity: string
          user_id: string
          workspace_id: string | null
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type: string
          created_at?: string
          id?: string
          is_acknowledged?: boolean
          message: string
          metadata?: Json | null
          severity?: string
          user_id: string
          workspace_id?: string | null
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          alert_type?: string
          created_at?: string
          id?: string
          is_acknowledged?: boolean
          message?: string
          metadata?: Json | null
          severity?: string
          user_id?: string
          workspace_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "spend_alerts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      suppression_list_client: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          organization_id: string
          reason: string | null
          suppression_type: string
          value: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          organization_id: string
          reason?: string | null
          suppression_type: string
          value: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          organization_id?: string
          reason?: string | null
          suppression_type?: string
          value?: string
        }
        Relationships: [
          {
            foreignKeyName: "suppression_list_client_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      suppression_list_global: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          reason: string | null
          suppression_type: string
          value: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          suppression_type: string
          value: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          suppression_type?: string
          value?: string
        }
        Relationships: []
      }
      team_activity: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_name: string | null
          entity_type: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_name?: string | null
          entity_type: string
          id?: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_name?: string | null
          entity_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      team_activity_log: {
        Row: {
          action_type: string
          created_at: string
          description: string | null
          id: string
          lead_id: string | null
          metadata: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_type: string
          created_at?: string
          description?: string | null
          id?: string
          lead_id?: string | null
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action_type?: string
          created_at?: string
          description?: string | null
          id?: string
          lead_id?: string | null
          metadata?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_activity_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      team_assignments: {
        Row: {
          assigned_at: string
          assigned_by: string
          assigned_to: string
          id: string
          lead_id: string
          notes: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by: string
          assigned_to: string
          id?: string
          lead_id: string
          notes?: string | null
        }
        Update: {
          assigned_at?: string
          assigned_by?: string
          assigned_to?: string
          id?: string
          lead_id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_assignments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      team_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          lead_id: string
          mentions: string[] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          lead_id: string
          mentions?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          lead_id?: string
          mentions?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_comments_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      team_performance_snapshots: {
        Row: {
          avg_response_time_minutes: number | null
          calls_made: number
          created_at: string
          emails_sent: number
          id: string
          leads_contacted: number
          leads_converted: number
          leads_created: number
          pipeline_value: number | null
          revenue_generated: number | null
          sms_sent: number
          snapshot_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avg_response_time_minutes?: number | null
          calls_made?: number
          created_at?: string
          emails_sent?: number
          id?: string
          leads_contacted?: number
          leads_converted?: number
          leads_created?: number
          pipeline_value?: number | null
          revenue_generated?: number | null
          sms_sent?: number
          snapshot_date?: string
          user_id: string
        }
        Update: {
          avg_response_time_minutes?: number | null
          calls_made?: number
          created_at?: string
          emails_sent?: number
          id?: string
          leads_contacted?: number
          leads_converted?: number
          leads_created?: number
          pipeline_value?: number | null
          revenue_generated?: number | null
          sms_sent?: number
          snapshot_date?: string
          user_id?: string
        }
        Relationships: []
      }
      user_dnc_numbers: {
        Row: {
          created_at: string
          phone: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          phone: string
          reason?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          phone?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_email_accounts: {
        Row: {
          created_at: string
          email_address: string
          id: string
          is_default: boolean
          is_verified: boolean
          label: string
          last_used_at: string | null
          smtp_host: string
          smtp_password_encrypted: string
          smtp_port: number
          smtp_username: string
          updated_at: string
          use_tls: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_address: string
          id?: string
          is_default?: boolean
          is_verified?: boolean
          label?: string
          last_used_at?: string | null
          smtp_host: string
          smtp_password_encrypted: string
          smtp_port?: number
          smtp_username: string
          updated_at?: string
          use_tls?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          email_address?: string
          id?: string
          is_default?: boolean
          is_verified?: boolean
          label?: string
          last_used_at?: string | null
          smtp_host?: string
          smtp_password_encrypted?: string
          smtp_port?: number
          smtp_username?: string
          updated_at?: string
          use_tls?: boolean
          user_id?: string
        }
        Relationships: []
      }
      user_monthly_credits: {
        Row: {
          created_at: string
          credits_used: number
          id: string
          monthly_allowance: number
          period_end: string
          period_start: string
          topup_credits: number
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits_used?: number
          id?: string
          monthly_allowance?: number
          period_end: string
          period_start: string
          topup_credits?: number
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          credits_used?: number
          id?: string
          monthly_allowance?: number
          period_end?: string
          period_start?: string
          topup_credits?: number
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_monthly_credits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          category: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          reference_id: string | null
          reference_type: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          reference_id?: string | null
          reference_type?: string | null
          title: string
          type?: string
          user_id: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          reference_id?: string | null
          reference_type?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_phone_numbers: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          label: string
          phone_number: string
          twilio_validation_code: string | null
          updated_at: string
          user_id: string
          verification_status: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          phone_number: string
          twilio_validation_code?: string | null
          updated_at?: string
          user_id: string
          verification_status?: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          label?: string
          phone_number?: string
          twilio_validation_code?: string | null
          updated_at?: string
          user_id?: string
          verification_status?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      validation_logs: {
        Row: {
          created_at: string
          id: string
          input_value: string
          lead_id: string
          provider: string | null
          result_details: Json | null
          result_status: Database["public"]["Enums"]["validation_status"]
          validation_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          input_value: string
          lead_id: string
          provider?: string | null
          result_details?: Json | null
          result_status: Database["public"]["Enums"]["validation_status"]
          validation_type: string
        }
        Update: {
          created_at?: string
          id?: string
          input_value?: string
          lead_id?: string
          provider?: string | null
          result_details?: Json | null
          result_status?: Database["public"]["Enums"]["validation_status"]
          validation_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "validation_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "scraped_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      verification_cache: {
        Row: {
          cache_key: string
          created_at: string
          expires_at: string
          id: string
          input_value: string
          provider: string | null
          result_data: Json | null
          result_status: string
          verification_type: string
        }
        ComputedFields: never
        Insert: {
          cache_key: string
          created_at?: string
          expires_at?: string
          id?: string
          input_value: string
          provider?: string | null
          result_data?: Json | null
          result_status: string
          verification_type: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          expires_at?: string
          id?: string
          input_value?: string
          provider?: string | null
          result_data?: Json | null
          result_status?: string
          verification_type?: string
        }
        Relationships: []
      }
      voice_agent_calls: {
        Row: {
          ai_transcript: string | null
          call_outcome: string | null
          call_summary: string | null
          client_id: string
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          lead_id: string
          recording_url: string | null
          script_template: string | null
          started_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          ai_transcript?: string | null
          call_outcome?: string | null
          call_summary?: string | null
          client_id: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          lead_id: string
          recording_url?: string | null
          script_template?: string | null
          started_at?: string | null
          status?: string
        }
        Update: {
          ai_transcript?: string | null
          call_outcome?: string | null
          call_summary?: string | null
          client_id?: string
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          lead_id?: string
          recording_url?: string | null
          script_template?: string | null
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "voice_agent_calls_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_delivery_log: {
        Row: {
          delivered_at: string
          error_message: string | null
          event_type: string
          id: string
          payload: NonNullable<Json>
          response_body: string | null
          response_status: number | null
          success: boolean
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          delivered_at?: string
          error_message?: string | null
          event_type: string
          id?: string
          payload: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          success: boolean
          webhook_id: string
        }
        Update: {
          delivered_at?: string
          error_message?: string | null
          event_type?: string
          id?: string
          payload?: NonNullable<Json>
          response_body?: string | null
          response_status?: number | null
          success?: boolean
          webhook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_delivery_log_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "client_webhooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_delivery_log_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "client_webhooks_safe"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_integrations: {
        Row: {
          client_id: string
          created_at: string
          id: string
          is_active: boolean
          last_triggered_at: string | null
          name: string
          trigger_event: string
          webhook_url: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_triggered_at?: string | null
          name: string
          trigger_event: string
          webhook_url: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_triggered_at?: string | null
          name?: string
          trigger_event?: string
          webhook_url?: string
        }
        Relationships: []
      }
      workspace_credit_pool: {
        Row: {
          created_at: string
          id: string
          period_end: string
          period_start: string
          pool_credits: number
          pool_used: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          period_end: string
          period_start: string
          pool_credits?: number
          pool_used?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          period_end?: string
          period_start?: string
          pool_credits?: number
          pool_used?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_credit_pool_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_memberships: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_memberships_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_settings: {
        Row: {
          cache_ttl_days: number
          created_at: string
          daily_credit_cap_per_user: number | null
          enable_team_credit_pool: boolean
          id: string
          mailing_address: string | null
          max_pages_per_domain: number | null
          max_provider_calls_per_lead: number | null
          max_targets_per_job: number | null
          updated_at: string
          viewer_consumes_seat: boolean
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          cache_ttl_days?: number
          created_at?: string
          daily_credit_cap_per_user?: number | null
          enable_team_credit_pool?: boolean
          id?: string
          mailing_address?: string | null
          max_pages_per_domain?: number | null
          max_provider_calls_per_lead?: number | null
          max_targets_per_job?: number | null
          updated_at?: string
          viewer_consumes_seat?: boolean
          workspace_id: string
        }
        Update: {
          cache_ttl_days?: number
          created_at?: string
          daily_credit_cap_per_user?: number | null
          enable_team_credit_pool?: boolean
          id?: string
          mailing_address?: string | null
          max_pages_per_domain?: number | null
          max_provider_calls_per_lead?: number | null
          max_targets_per_job?: number | null
          updated_at?: string
          viewer_consumes_seat?: boolean
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          billing_email: string | null
          billing_status: Database["public"]["Enums"]["billing_status"]
          created_at: string
          created_by: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          name: string
          plan_tier: Database["public"]["Enums"]["plan_tier"]
          seats_purchased: number
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          stripe_subscription_item_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_email?: string | null
          billing_status?: Database["public"]["Enums"]["billing_status"]
          created_at?: string
          created_by: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          name: string
          plan_tier?: Database["public"]["Enums"]["plan_tier"]
          seats_purchased?: number
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          stripe_subscription_item_id?: string | null
          updated_at?: string
        }
        Update: {
          billing_email?: string | null
          billing_status?: Database["public"]["Enums"]["billing_status"]
          created_at?: string
          created_by?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          name?: string
          plan_tier?: Database["public"]["Enums"]["plan_tier"]
          seats_purchased?: number
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          stripe_subscription_item_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      client_api_keys_safe: {
        Row: {
          api_key_prefix: string | null
          created_at: string | null
          created_by: string | null
          expires_at: string | null
          id: string | null
          is_active: boolean | null
          key_name: string | null
          last_used_at: string | null
          organization_id: string | null
          permissions: Json | null
          rate_limit_per_minute: number | null
        }
        ComputedFields: never
        Insert: {
          api_key_prefix?: string | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string | null
          is_active?: boolean | null
          key_name?: string | null
          last_used_at?: string | null
          organization_id?: string | null
          permissions?: Json | null
          rate_limit_per_minute?: number | null
        }
        Update: {
          api_key_prefix?: string | null
          created_at?: string | null
          created_by?: string | null
          expires_at?: string | null
          id?: string | null
          is_active?: boolean | null
          key_name?: string | null
          last_used_at?: string | null
          organization_id?: string | null
          permissions?: Json | null
          rate_limit_per_minute?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "client_api_keys_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      client_webhooks_safe: {
        Row: {
          created_at: string | null
          created_by: string | null
          events: Json | null
          failure_count: number | null
          id: string | null
          is_active: boolean | null
          last_triggered_at: string | null
          name: string | null
          organization_id: string | null
          webhook_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          events?: Json | null
          failure_count?: number | null
          id?: string | null
          is_active?: boolean | null
          last_triggered_at?: string | null
          name?: string | null
          organization_id?: string | null
          webhook_url?: string | null
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          events?: Json | null
          failure_count?: number | null
          id?: string | null
          is_active?: boolean | null
          last_triggered_at?: string | null
          name?: string | null
          organization_id?: string | null
          webhook_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_webhooks_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "client_organizations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      call_outcome_answered: { Args: { p_outcome: string }; Returns: boolean }
      check_chat_rate_limit: {
        Args: { session_uuid: string }
        Returns: boolean
      }
      check_city_access: { Args: { p_location: string }; Returns: Json }
      consume_action_credits: {
        Args: {
          p_action_key: string
          p_reference_id?: string
          p_units?: number
        }
        Returns: Json
      }
      consume_action_credits_for_user: {
        Args: {
          p_action_key: string
          p_reference_id?: string
          p_units?: number
          p_user_id: string
        }
        Returns: Json
      }
      consume_ai_message: { Args: Record<PropertyKey, never>; Returns: Json }
      consume_ai_message_for_user: {
        Args: { p_user_id: string }
        Returns: Json
      }
      contact_feedback_signals: {
        Args: { p_values: string[] }
        Returns: {
          correct_reports: number
          value: string
          wrong_reports: number
        }[]
      }
      ensure_default_follow_up_plans: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      finish_owner_contact_lookup: {
        Args: {
          p_email: boolean
          p_error?: string
          p_id: string
          p_listing?: Json
          p_phone: boolean
          p_provider_response?: Json
        }
        Returns: Json
      }
      get_organization_api_keys: {
        Args: { p_organization_id: string }
        Returns: {
          api_key_prefix: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          is_active: boolean
          key_name: string
          last_used_at: string
          organization_id: string
          permissions: Json
          rate_limit_per_minute: number
        }[]
      }
      get_organization_webhooks: {
        Args: { p_organization_id: string }
        Returns: {
          created_at: string
          created_by: string
          events: Json
          failure_count: number
          id: string
          is_active: boolean
          last_triggered_at: string
          name: string
          organization_id: string
          webhook_url: string
        }[]
      }
      get_persona_analytics: { Args: Record<PropertyKey, never>; Returns: Json }
      get_persona_experiment_analytics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_user_organization: { Args: { p_user_id: string }; Returns: string }
      get_user_workspace_id: { Args: { _user_id: string }; Returns: string }
      get_user_workspace_role: {
        Args: { _user_id: string; _workspace_id: string }
        Returns: Database["public"]["Enums"]["workspace_role"]
      }
      get_workspace_seats_used: {
        Args: { _workspace_id: string }
        Returns: number
      }
      goal_day_counts: {
        Args: { p_days: number; p_tz: string; p_user_id: string }
        Returns: {
          contacted: number
          day: string
          followups: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      log_tracked_call: {
        Args: {
          p_call_date?: string
          p_dialed_phone?: string
          p_duration_seconds?: number
          p_follow_up_date?: string
          p_lead_id: string
          p_next_step?: string
          p_note?: string
          p_outcome: string
        }
        Returns: string
      }
      mark_owner_lookup_email_alert_sent: {
        Args: { p_kind: string }
        Returns: undefined
      }
      materialize_plan_steps: {
        Args: { p_enrollment?: string }
        Returns: number
      }
      my_goal_day_counts: {
        Args: { p_days: number; p_tz: string }
        Returns: {
          contacted: number
          day: string
          followups: number
        }[]
      }
      my_owner_lookup_allowance: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      normalize_city_key: { Args: { p_location: string }; Returns: string }
      normalize_email: { Args: { p_email: string }; Returns: string }
      normalize_phone: { Args: { p_phone: string }; Returns: string }
      owner_accuracy_analytics: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      owner_phone_answer_stats: { Args: { p_from: string }; Returns: Json }
      owner_provider_daily_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          cached: number
          calls: number
          cost_estimate: number
          provider: string
        }[]
      }
      owner_provider_dashboard: { Args: { p_days?: number }; Returns: Json }
      owner_provider_window_stats: {
        Args: { p_from: string; p_provider: string }
        Returns: Json
      }
      owner_recent_tracked_calls: { Args: { p_from: string }; Returns: Json }
      phone_compliance_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          checked: number
          dnc_known: number
          litigators: number
          on_dnc: number
          tcpa_known: number
        }[]
      }
      record_owner_lookup_email_alert: {
        Args: { p_details: Json; p_kind: string; p_message: string }
        Returns: Json
      }
      reserve_owner_provider_call: {
        Args: {
          p_advanced?: boolean
          p_cache_key: string
          p_endpoint: string
          p_lead_id: string
          p_provider: string
        }
        Returns: Json
      }
      stop_lead_plans: {
        Args: { p_lead: string; p_reason: string }
        Returns: undefined
      }
      verify_job_token: {
        Args: { p_name: string; p_token: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "client"
      billing_status:
        | "active"
        | "past_due"
        | "canceled"
        | "trialing"
        | "incomplete"
      enrichment_provider:
        | "apollo"
        | "hunter"
        | "clearbit"
        | "manual"
        | "pdl"
        | "snovio"
        | "rocketreach"
        | "lusha"
        | "contactout"
        | "google_search"
      evidence_type:
        | "on_page_text"
        | "structured_data"
        | "pdf"
        | "enrichment_provider"
      lead_status:
        | "new"
        | "contacted"
        | "qualified"
        | "converted"
        | "lost"
        | "appointment_set"
        | "listing_signed"
      plan_tier: "free" | "starter" | "growth" | "scale" | "enterprise"
      scrape_job_status:
        | "draft"
        | "queued"
        | "running"
        | "paused"
        | "completed"
        | "failed"
        | "cancelled"
      scraped_lead_status:
        | "new"
        | "review"
        | "approved"
        | "assigned"
        | "in_progress"
        | "won"
        | "lost"
        | "rejected"
      scraped_page_status:
        | "pending"
        | "scraping"
        | "scraped"
        | "failed"
        | "blocked"
        | "skipped"
      validation_status: "unverified" | "likely_valid" | "verified" | "invalid"
      workspace_role: "owner" | "admin" | "member" | "viewer"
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
      app_role: ["admin", "client"],
      billing_status: [
        "active",
        "past_due",
        "canceled",
        "trialing",
        "incomplete",
      ],
      enrichment_provider: [
        "apollo",
        "hunter",
        "clearbit",
        "manual",
        "pdl",
        "snovio",
        "rocketreach",
        "lusha",
        "contactout",
        "google_search",
      ],
      evidence_type: [
        "on_page_text",
        "structured_data",
        "pdf",
        "enrichment_provider",
      ],
      lead_status: [
        "new",
        "contacted",
        "qualified",
        "converted",
        "lost",
        "appointment_set",
        "listing_signed",
      ],
      plan_tier: ["free", "starter", "growth", "scale", "enterprise"],
      scrape_job_status: [
        "draft",
        "queued",
        "running",
        "paused",
        "completed",
        "failed",
        "cancelled",
      ],
      scraped_lead_status: [
        "new",
        "review",
        "approved",
        "assigned",
        "in_progress",
        "won",
        "lost",
        "rejected",
      ],
      scraped_page_status: [
        "pending",
        "scraping",
        "scraped",
        "failed",
        "blocked",
        "skipped",
      ],
      validation_status: ["unverified", "likely_valid", "verified", "invalid"],
      workspace_role: ["owner", "admin", "member", "viewer"],
    },
  },
} as const
