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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      cycle_entries: {
        Row: {
          break_end: string | null
          break_start: string | null
          created_at: string
          end_time: string | null
          id: string
          is_untimed: boolean
          notes: string
          planned_minutes: number
          sort_order: number
          start_time: string | null
          subject_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          break_end?: string | null
          break_start?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          is_untimed?: boolean
          notes?: string
          planned_minutes?: number
          sort_order?: number
          start_time?: string | null
          subject_id: string
          user_id: string
        }
        Update: {
          break_end?: string | null
          break_start?: string | null
          created_at?: string
          end_time?: string | null
          id?: string
          is_untimed?: boolean
          notes?: string
          planned_minutes?: number
          sort_order?: number
          start_time?: string | null
          subject_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cycle_entries_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_progress: {
        Row: {
          created_at: string
          date: string
          entry_id: string
          id: string
          studied_seconds: number
          subject_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          entry_id: string
          id?: string
          studied_seconds?: number
          subject_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          entry_id?: string
          id?: string
          studied_seconds?: number
          subject_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_progress_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      day_times: {
        Row: {
          break_end: string | null
          break_start: string | null
          created_at: string
          day_of_week: number
          end_time: string | null
          id: string
          start_time: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          break_end?: string | null
          break_start?: string | null
          created_at?: string
          day_of_week: number
          end_time?: string | null
          id?: string
          start_time?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          break_end?: string | null
          break_start?: string | null
          created_at?: string
          day_of_week?: number
          end_time?: string | null
          id?: string
          start_time?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      exam_subject_results: {
        Row: {
          created_at: string
          exam_id: string
          id: string
          questions_correct: number
          questions_total: number
          subject_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          exam_id: string
          id?: string
          questions_correct: number
          questions_total: number
          subject_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          exam_id?: string
          id?: string
          questions_correct?: number
          questions_total?: number
          subject_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_subject_results_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_subject_results_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          created_at: string
          date: string
          id: string
          kind: string
          name: string
          notes: string
          subject_ids: string[]
          subject_question_counts: NonNullable<Json>
          url: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          kind?: string
          name: string
          notes?: string
          subject_ids?: string[]
          subject_question_counts?: NonNullable<Json>
          url?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          kind?: string
          name?: string
          notes?: string
          subject_ids?: string[]
          subject_question_counts?: NonNullable<Json>
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      law_readings: {
        Row: {
          articles: string
          created_at: string
          date: string
          done: boolean
          id: string
          law: string
          planned_minutes: number
          read_seconds: number
          sort_order: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          articles?: string
          created_at?: string
          date?: string
          done?: boolean
          id?: string
          law: string
          planned_minutes?: number
          read_seconds?: number
          sort_order?: number
          status?: string
          user_id: string
        }
        Update: {
          articles?: string
          created_at?: string
          date?: string
          done?: boolean
          id?: string
          law?: string
          planned_minutes?: number
          read_seconds?: number
          sort_order?: number
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      notes: {
        Row: {
          content: string | null
          created_at: string
          id: string
          subject_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          subject_id?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          subject_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_entries: {
        Row: {
          created_at: string
          date: string | null
          day_of_week: number
          id: string
          notes: string | null
          planned_minutes: number
          recurring: boolean
          subject_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string | null
          day_of_week?: number
          id?: string
          notes?: string | null
          planned_minutes?: number
          recurring?: boolean
          subject_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string | null
          day_of_week?: number
          id?: string
          notes?: string | null
          planned_minutes?: number
          recurring?: boolean
          subject_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_entries_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_preset_entries: {
        Row: {
          created_at: string
          date: string | null
          day_of_week: number
          id: string
          notes: string
          planned_minutes: number
          preset_id: string
          recurring: boolean
          subject_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date?: string | null
          day_of_week?: number
          id?: string
          notes?: string
          planned_minutes?: number
          preset_id: string
          recurring?: boolean
          subject_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string | null
          day_of_week?: number
          id?: string
          notes?: string
          planned_minutes?: number
          preset_id?: string
          recurring?: boolean
          subject_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_preset_entries_preset_id_fkey"
            columns: ["preset_id"]
            isOneToOne: false
            referencedRelation: "schedule_presets"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_presets: {
        Row: {
          created_at: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      study_logs: {
        Row: {
          created_at: string
          date: string
          id: string
          notes: string
          questions_correct: number
          questions_wrong: number
          schedule_entry_id: string
          subject_id: string
          time_studied_seconds: number
          topic_id: string
          topic_name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          date: string
          id?: string
          notes?: string
          questions_correct?: number
          questions_wrong?: number
          schedule_entry_id?: string
          subject_id: string
          time_studied_seconds?: number
          topic_id?: string
          topic_name?: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          notes?: string
          questions_correct?: number
          questions_wrong?: number
          schedule_entry_id?: string
          subject_id?: string
          time_studied_seconds?: number
          topic_id?: string
          topic_name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_logs_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      study_trail_tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          done: boolean
          exercise: string
          id: string
          sort_order: number
          source_progress: string
          subject: string
          task_number: number | null
          topic: string
          trail_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          done?: boolean
          exercise?: string
          id?: string
          sort_order?: number
          source_progress?: string
          subject?: string
          task_number?: number | null
          topic: string
          trail_id: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          done?: boolean
          exercise?: string
          id?: string
          sort_order?: number
          source_progress?: string
          subject?: string
          task_number?: number | null
          topic?: string
          trail_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_trail_tasks_trail_id_fkey"
            columns: ["trail_id"]
            isOneToOne: false
            referencedRelation: "study_trails"
            referencedColumns: ["id"]
          },
        ]
      }
      study_trails: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          user_id?: string
        }
        Relationships: []
      }
      subjects: {
        Row: {
          category: string
          color: string | null
          created_at: string
          id: string
          name: string
          pdf_url: string | null
          user_id: string
          web_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string
          color?: string | null
          created_at?: string
          id?: string
          name: string
          pdf_url?: string | null
          user_id: string
          web_url?: string | null
        }
        Update: {
          category?: string
          color?: string | null
          created_at?: string
          id?: string
          name?: string
          pdf_url?: string | null
          user_id?: string
          web_url?: string | null
        }
        Relationships: []
      }
      topics: {
        Row: {
          created_at: string
          id: string
          last_read_at: string | null
          name: string
          parent_id: string | null
          pdf_url: string | null
          sort_order: number
          subject_id: string
          user_id: string
          web_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_read_at?: string | null
          name: string
          parent_id?: string | null
          pdf_url?: string | null
          sort_order?: number
          subject_id: string
          user_id: string
          web_url?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_read_at?: string | null
          name?: string
          parent_id?: string | null
          pdf_url?: string | null
          sort_order?: number
          subject_id?: string
          user_id?: string
          web_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "topics_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topics_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_settings: {
        Row: {
          active_cycle_index: number
          completed_cycles_count: number
          created_at: string
          id: string
          note_font: string | null
          note_size: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active_cycle_index?: number
          completed_cycles_count?: number
          created_at?: string
          id?: string
          note_font?: string | null
          note_size?: string | null
          user_id: string
        }
        Update: {
          active_cycle_index?: number
          completed_cycles_count?: number
          created_at?: string
          id?: string
          note_font?: string | null
          note_size?: string | null
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
