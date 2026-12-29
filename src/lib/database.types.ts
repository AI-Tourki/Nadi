
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "book_covers": {
                  Row: {
                    "book_id": string,"chosen_by": string | null,"cover_id": number,"created_at": string,"language": string,"removed_at": string | null,"source": string | null,"undone_at": string | null,"uploaded": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"chosen_by"?: string | null,"cover_id": number,"created_at"?: string,"language": string,"removed_at"?: string | null,"source"?: string | null,"undone_at"?: string | null,"uploaded"?: boolean
                  }
                  Update: {
                    "book_id"?: string,"chosen_by"?: string | null,"cover_id"?: number,"created_at"?: string,"language"?: string,"removed_at"?: string | null,"source"?: string | null,"undone_at"?: string | null,"uploaded"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_covers_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "book_covers_chosen_by_fkey"
      columns: ["chosen_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"book_sections": {
                  Row: {
                    "book_id": string,"id": string,"label_ar": string | null,"label_en": string | null,"label_reveals_plot": boolean,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"id"?: string,"label_ar"?: string | null,"label_en"?: string | null,"label_reveals_plot"?: boolean,"position": number
                  }
                  Update: {
                    "book_id"?: string,"id"?: string,"label_ar"?: string | null,"label_en"?: string | null,"label_reveals_plot"?: boolean,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "book_sections_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    }
                  ]
                },"books": {
                  Row: {
                    "author_ar": string | null,"author_en": string | null,"client_id": string,"created_at": string,"created_by": string | null,"id": string,"search_text": string,"title_ar": string | null,"title_en": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "author_ar"?: string | null,"author_en"?: string | null,"client_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"search_text"?: never,"title_ar"?: string | null,"title_en"?: string | null
                  }
                  Update: {
                    "author_ar"?: string | null,"author_en"?: string | null,"client_id"?: string,"created_at"?: string,"created_by"?: string | null,"id"?: string,"search_text"?: never,"title_ar"?: string | null,"title_en"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "books_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"club_members": {
                  Row: {
                    "club_id": string,"created_at": string,"is_selected": boolean,"joined_openly": boolean,"status": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"created_at"?: string,"is_selected"?: boolean,"joined_openly"?: boolean,"status": string,"user_id": string
                  }
                  Update: {
                    "club_id"?: string,"created_at"?: string,"is_selected"?: boolean,"joined_openly"?: boolean,"status"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "club_members_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "club_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"club_progress": {
                  Row: {
                    "club_id": string,"club_section_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"club_section_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "club_id"?: string,"club_section_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "club_progress_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "club_progress_club_section_id_club_id_fkey"
      columns: ["club_section_id","club_id"]
isOneToOne: false
      referencedRelation: "club_sections"
      referencedColumns: ["id","club_id"]
    },{
      foreignKeyName: "club_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"club_sections": {
                  Row: {
                    "book_section_id": string | null,"club_id": string,"id": string,"label_ar": string | null,"label_en": string | null,"label_reveals_plot": boolean,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "book_section_id"?: string | null,"club_id": string,"id"?: string,"label_ar"?: string | null,"label_en"?: string | null,"label_reveals_plot"?: boolean,"position": number
                  }
                  Update: {
                    "book_section_id"?: string | null,"club_id"?: string,"id"?: string,"label_ar"?: string | null,"label_en"?: string | null,"label_reveals_plot"?: boolean,"position"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "club_sections_book_section_id_fkey"
      columns: ["book_section_id"]
isOneToOne: false
      referencedRelation: "book_sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "club_sections_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    }
                  ]
                },"club_visits": {
                  Row: {
                    "club_id": string,"user_id": string,"visited_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"user_id": string,"visited_at"?: string
                  }
                  Update: {
                    "club_id"?: string,"user_id"?: string,"visited_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "club_visits_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "club_visits_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"clubs": {
                  Row: {
                    "archived_at": string | null,"book_id": string,"client_id": string,"created_at": string,"description": string,"host_id": string | null,"id": string,"join_policy": string,"language": string,"name": string,"reply_policy": string,"rules": string,"start_policy": string
                  }
                  ComputedFields: never
                  Insert: {
                    "archived_at"?: string | null,"book_id": string,"client_id": string,"created_at"?: string,"description"?: string,"host_id"?: string | null,"id"?: string,"join_policy"?: string,"language": string,"name": string,"reply_policy"?: string,"rules": string,"start_policy"?: string
                  }
                  Update: {
                    "archived_at"?: string | null,"book_id"?: string,"client_id"?: string,"created_at"?: string,"description"?: string,"host_id"?: string | null,"id"?: string,"join_policy"?: string,"language"?: string,"name"?: string,"reply_policy"?: string,"rules"?: string,"start_policy"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "clubs_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "clubs_host_id_fkey"
      columns: ["host_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"journal_entries": {
                  Row: {
                    "body": string,"book_section_id": string | null,"client_id": string,"created_at": string,"id": string,"kind": string,"original_deleted": boolean,"reflects_on_id": string | null,"section_label_ar": string | null,"section_label_en": string | null,"section_position": number | null,"shelf_entry_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"book_section_id"?: string | null,"client_id": string,"created_at"?: string,"id"?: string,"kind"?: string,"original_deleted"?: boolean,"reflects_on_id"?: string | null,"section_label_ar"?: string | null,"section_label_en"?: string | null,"section_position"?: number | null,"shelf_entry_id": string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "body"?: string,"book_section_id"?: string | null,"client_id"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"original_deleted"?: boolean,"reflects_on_id"?: string | null,"section_label_ar"?: string | null,"section_label_en"?: string | null,"section_position"?: number | null,"shelf_entry_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "journal_entries_book_section_id_fkey"
      columns: ["book_section_id"]
isOneToOne: false
      referencedRelation: "book_sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_entries_reflects_on_id_fkey"
      columns: ["reflects_on_id"]
isOneToOne: false
      referencedRelation: "journal_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "journal_entries_shelf_entry_id_user_id_fkey"
      columns: ["shelf_entry_id","user_id"]
isOneToOne: false
      referencedRelation: "shelf_entries"
      referencedColumns: ["id","user_id"]
    },{
      foreignKeyName: "journal_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "actor_id": string | null,"club_id": string,"created_at": string,"id": string,"kind": string,"read_at": string | null,"reply_id": string | null,"thread_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"club_id": string,"created_at"?: string,"id"?: string,"kind": string,"read_at"?: string | null,"reply_id"?: string | null,"thread_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "actor_id"?: string | null,"club_id"?: string,"created_at"?: string,"id"?: string,"kind"?: string,"read_at"?: string | null,"reply_id"?: string | null,"thread_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_reply_id_fkey"
      columns: ["reply_id"]
isOneToOne: false
      referencedRelation: "replies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "threads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_updated_at": string | null,"bio": string,"created_at": string,"display_name": string,"id": string,"preferred_languages": (string)[],"show_clubs": boolean,"show_progress": boolean,"show_shelves": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_updated_at"?: string | null,"bio"?: string,"created_at"?: string,"display_name": string,"id": string,"preferred_languages"?: (string)[],"show_clubs"?: boolean,"show_progress"?: boolean,"show_shelves"?: boolean
                  }
                  Update: {
                    "avatar_updated_at"?: string | null,"bio"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"preferred_languages"?: (string)[],"show_clubs"?: boolean,"show_progress"?: boolean,"show_shelves"?: boolean
                  }
                  Relationships: [
                    
                  ]
                },"replies": {
                  Row: {
                    "author_id": string | null,"body": string | null,"client_id": string,"created_at": string,"edited_at": string | null,"id": string,"removed_at": string | null,"removed_by": string | null,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body"?: string | null,"client_id": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"thread_id": string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string | null,"client_id"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"removed_at"?: string | null,"removed_by"?: string | null,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "replies_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "replies_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "threads"
      referencedColumns: ["id"]
    }
                  ]
                },"reports": {
                  Row: {
                    "club_id": string,"created_at": string,"details": string,"id": string,"reason": string,"reply_id": string | null,"reporter_id": string | null,"resolution": string | null,"resolved_at": string | null,"thread_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "club_id": string,"created_at"?: string,"details"?: string,"id"?: string,"reason": string,"reply_id"?: string | null,"reporter_id"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"thread_id": string
                  }
                  Update: {
                    "club_id"?: string,"created_at"?: string,"details"?: string,"id"?: string,"reason"?: string,"reply_id"?: string | null,"reporter_id"?: string | null,"resolution"?: string | null,"resolved_at"?: string | null,"thread_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reply_id_fkey"
      columns: ["reply_id"]
isOneToOne: false
      referencedRelation: "replies"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: false
      referencedRelation: "threads"
      referencedColumns: ["id"]
    }
                  ]
                },"shared_entries": {
                  Row: {
                    "created_at": string,"journal_entry_id": string,"thread_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"journal_entry_id": string,"thread_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"journal_entry_id"?: string,"thread_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shared_entries_journal_entry_id_fkey"
      columns: ["journal_entry_id"]
isOneToOne: false
      referencedRelation: "journal_entries"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shared_entries_thread_id_fkey"
      columns: ["thread_id"]
isOneToOne: true
      referencedRelation: "threads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shared_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"shelf_entries": {
                  Row: {
                    "book_id": string,"created_at": string,"current_label": string | null,"current_section_id": string | null,"finished_at": string | null,"id": string,"progress_updated_at": string | null,"started_at": string | null,"status": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "book_id": string,"created_at"?: string,"current_label"?: string | null,"current_section_id"?: string | null,"finished_at"?: string | null,"id"?: string,"progress_updated_at"?: string | null,"started_at"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Update: {
                    "book_id"?: string,"created_at"?: string,"current_label"?: string | null,"current_section_id"?: string | null,"finished_at"?: string | null,"id"?: string,"progress_updated_at"?: string | null,"started_at"?: string | null,"status"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "shelf_entries_book_id_fkey"
      columns: ["book_id"]
isOneToOne: false
      referencedRelation: "books"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "shelf_entries_current_section_id_book_id_fkey"
      columns: ["current_section_id","book_id"]
isOneToOne: false
      referencedRelation: "book_sections"
      referencedColumns: ["id","book_id"]
    },{
      foreignKeyName: "shelf_entries_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"threads": {
                  Row: {
                    "author_id": string | null,"body": string | null,"client_id": string,"club_id": string,"club_section_id": string,"created_at": string,"edited_at": string | null,"id": string,"pinned_at": string | null,"removed_at": string | null,"removed_by": string | null,"title": string | null,"visibility": string
                  }
                  ComputedFields: never
                  Insert: {
                    "author_id"?: string | null,"body"?: string | null,"client_id": string,"club_id": string,"club_section_id": string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"pinned_at"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"title"?: string | null,"visibility"?: string
                  }
                  Update: {
                    "author_id"?: string | null,"body"?: string | null,"client_id"?: string,"club_id"?: string,"club_section_id"?: string,"created_at"?: string,"edited_at"?: string | null,"id"?: string,"pinned_at"?: string | null,"removed_at"?: string | null,"removed_by"?: string | null,"title"?: string | null,"visibility"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "threads_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threads_club_id_fkey"
      columns: ["club_id"]
isOneToOne: false
      referencedRelation: "clubs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "threads_club_section_id_club_id_fkey"
      columns: ["club_section_id","club_id"]
isOneToOne: false
      referencedRelation: "club_sections"
      referencedColumns: ["id","club_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_deletion_preview":
{ Args: Record<PropertyKey, never>; Returns: {
              "club_id": string,"name": string,"other_members": number,"outcome": string
            }[]
                           },
"add_club_section":
{ Args: { "p_after": string,"p_club": string,"p_label_ar": string,"p_label_en": string,"p_reveals_plot"?: boolean }; Returns: string
                           },
"book_sections_open":
{ Args: { "p_book": string }; Returns: boolean
                           },
"club_member_counts":
{ Args: { "p_clubs": (string)[] }; Returns: {
              "club_id": string,"members": number
            }[]
                           },
"cover_picture":
{ Args: { "p_cover": number }; Returns: string
                           },
"create_book":
{ Args: { "p_author_ar": string,"p_author_en": string,"p_client_id": string,"p_sections"?: Json,"p_title_ar": string,"p_title_en": string }; Returns: string
                           },
"create_club":
{ Args: { "p_book": string,"p_client_id": string,"p_description": string,"p_join_policy": string,"p_language": string,"p_name": string,"p_reply_policy": string,"p_rules": string,"p_sections"?: Json,"p_start_policy": string }; Returns: string
                           },
"create_reply":
{ Args: { "p_body": string,"p_client_id": string,"p_thread": string }; Returns: string
                           },
"create_thread":
{ Args: { "p_body": string,"p_client_id": string,"p_club": string,"p_section": string,"p_title": string,"p_visibility"?: string }; Returns: string
                           },
"join_club":
{ Args: { "p_club": string }; Returns: string
                           },
"leave_club":
{ Args: { "p_club": string }; Returns: undefined
                           },
"manage_member":
{ Args: { "p_action": string,"p_club": string,"p_user": string }; Returns: undefined
                           },
"pin_thread":
{ Args: { "p_pinned": boolean,"p_thread": string }; Returns: undefined
                           },
"prepare_account_deletion":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"profile_clubs":
{ Args: { "p_profile": string }; Returns: {
              "club_id": string
            }[]
                           },
"profile_shelf":
{ Args: { "p_profile": string }; Returns: {
              "book_id": string,"section_count": number,"section_position": number,"status": string
            }[]
                           },
"record_club_visit":
{ Args: { "p_club": string }; Returns: undefined
                           },
"remove_from_shelf":
{ Args: { "p_shelf_entry": string }; Returns: undefined
                           },
"remove_own_post":
{ Args: { "p_reply"?: string,"p_thread"?: string }; Returns: undefined
                           },
"removed_covers":
{ Args: { "p_book": string }; Returns: (number)[]
                           },
"report_post":
{ Args: { "p_details"?: string,"p_reason": string,"p_reply"?: string,"p_thread": string }; Returns: undefined
                           },
"resolve_report":
{ Args: { "p_report": string,"p_resolution": string,"p_section"?: string }; Returns: undefined
                           },
"save_cover_search":
{ Args: { "p_book": string,"p_found": Json,"p_language": string }; Returns: undefined
                           },
"saved_cover_search":
{ Args: { "p_book": string,"p_language": string }; Returns: Json
                           },
"search_books":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_query"?: string }; Returns: {
              "author_ar": string,"author_en": string,"id": string,"title_ar": string,"title_en": string
            }[]
                           },
"search_clubs":
{ Args: { "p_book"?: string,"p_language"?: string,"p_limit"?: number,"p_offset"?: number,"p_query"?: string }; Returns: {
              "id": string
            }[]
                           },
"set_book_cover":
{ Args: { "p_book": string,"p_cover_id": number,"p_language": string,"p_source": string }; Returns: undefined
                           },
"set_book_sections":
{ Args: { "p_book": string,"p_sections": Json }; Returns: undefined
                           },
"share_entry":
{ Args: { "p_body": string,"p_client_id": string,"p_club": string,"p_entry": string,"p_section": string,"p_title": string,"p_visibility"?: string }; Returns: string
                           },
"similar_books":
{ Args: { "p_title_ar": string,"p_title_en": string }; Returns: {
              "author_ar": string,"author_en": string,"id": string,"title_ar": string,"title_en": string
            }[]
                           },
"start_cover_search":
{ Args: { "p_book": string }; Returns: number
                           },
"undo_book_cover":
{ Args: { "p_book": string,"p_language": string }; Returns: undefined
                           },
"upload_book_cover":
{ Args: { "p_book": string,"p_language": string,"p_picture": string }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
