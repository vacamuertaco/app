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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      anunciante: {
        Row: {
          actualizado_en: string
          anios_en_la_zona: number | null
          condicion_iva: string | null
          creado_en: string
          cuit: string | null
          direccion: string | null
          domicilio_fiscal: string | null
          email_consultas: string | null
          email_facturas: string | null
          facturacion_cuit: string | null
          facturacion_nombre: string | null
          id: string
          localidad_base_id: number | null
          nombre_visible: string
          personal_rango: string | null
          presentacion: string | null
          razon_social: string | null
          sitio_web: string | null
          terminos_aceptados_en: string | null
          tipo: string
          whatsapp: string | null
        }
        Insert: {
          actualizado_en?: string
          anios_en_la_zona?: number | null
          condicion_iva?: string | null
          creado_en?: string
          cuit?: string | null
          direccion?: string | null
          domicilio_fiscal?: string | null
          email_consultas?: string | null
          email_facturas?: string | null
          facturacion_cuit?: string | null
          facturacion_nombre?: string | null
          id: string
          localidad_base_id?: number | null
          nombre_visible: string
          personal_rango?: string | null
          presentacion?: string | null
          razon_social?: string | null
          sitio_web?: string | null
          terminos_aceptados_en?: string | null
          tipo: string
          whatsapp?: string | null
        }
        Update: {
          actualizado_en?: string
          anios_en_la_zona?: number | null
          condicion_iva?: string | null
          creado_en?: string
          cuit?: string | null
          direccion?: string | null
          domicilio_fiscal?: string | null
          email_consultas?: string | null
          email_facturas?: string | null
          facturacion_cuit?: string | null
          facturacion_nombre?: string | null
          id?: string
          localidad_base_id?: number | null
          nombre_visible?: string
          personal_rango?: string | null
          presentacion?: string | null
          razon_social?: string | null
          sitio_web?: string | null
          terminos_aceptados_en?: string | null
          tipo?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "anunciante_localidad_base_id_fkey"
            columns: ["localidad_base_id"]
            isOneToOne: false
            referencedRelation: "localidad"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          accion: string
          actor_id: string | null
          actor_rol: string | null
          antes: Json | null
          despues: Json | null
          entidad: string
          entidad_id: string | null
          id: number
          meta: Json
          ocurrido_en: string
        }
        Insert: {
          accion: string
          actor_id?: string | null
          actor_rol?: string | null
          antes?: Json | null
          despues?: Json | null
          entidad: string
          entidad_id?: string | null
          id?: never
          meta?: Json
          ocurrido_en?: string
        }
        Update: {
          accion?: string
          actor_id?: string | null
          actor_rol?: string | null
          antes?: Json | null
          despues?: Json | null
          entidad?: string
          entidad_id?: string | null
          id?: never
          meta?: Json
          ocurrido_en?: string
        }
        Relationships: []
      }
      categoria: {
        Row: {
          activo: boolean
          created_at: string
          id: number
          nombre: string
          orden: number
          publico: Database["public"]["Enums"]["publico_destino"] | null
          seccion_id: number
          slug: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id?: never
          nombre: string
          orden?: number
          publico?: Database["public"]["Enums"]["publico_destino"] | null
          seccion_id: number
          slug: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id?: never
          nombre?: string
          orden?: number
          publico?: Database["public"]["Enums"]["publico_destino"] | null
          seccion_id?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categoria_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "seccion"
            referencedColumns: ["id"]
          },
        ]
      }
      lista_item: {
        Row: {
          activo: boolean
          clave: string
          created_at: string
          etiqueta: string
          id: number
          lista: string
          metadata: Json
          orden: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          clave: string
          created_at?: string
          etiqueta: string
          id?: never
          lista: string
          metadata?: Json
          orden?: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          clave?: string
          created_at?: string
          etiqueta?: string
          id?: never
          lista?: string
          metadata?: Json
          orden?: number
          updated_at?: string
        }
        Relationships: []
      }
      localidad: {
        Row: {
          activo: boolean
          created_at: string
          id: number
          lat: number | null
          lng: number | null
          nombre: string
          orden: number
          provincia_id: number
          slug: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id?: never
          lat?: number | null
          lng?: number | null
          nombre: string
          orden?: number
          provincia_id: number
          slug: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id?: never
          lat?: number | null
          lng?: number | null
          nombre?: string
          orden?: number
          provincia_id?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "localidad_provincia_id_fkey"
            columns: ["provincia_id"]
            isOneToOne: false
            referencedRelation: "provincia"
            referencedColumns: ["id"]
          },
        ]
      }
      provincia: {
        Row: {
          created_at: string
          id: number
          nombre: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: never
          nombre: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: never
          nombre?: string
          slug?: string
        }
        Relationships: []
      }
      seccion: {
        Row: {
          activo: boolean
          created_at: string
          id: number
          nombre: string
          orden: number
          slug: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          created_at?: string
          id?: never
          nombre: string
          orden?: number
          slug: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          created_at?: string
          id?: never
          nombre?: string
          orden?: number
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      subcategoria: {
        Row: {
          activo: boolean
          categoria_id: number
          created_at: string
          id: number
          nombre: string
          orden: number
          slug: string
          updated_at: string
        }
        Insert: {
          activo?: boolean
          categoria_id: number
          created_at?: string
          id?: never
          nombre: string
          orden?: number
          slug: string
          updated_at?: string
        }
        Update: {
          activo?: boolean
          categoria_id?: number
          created_at?: string
          id?: never
          nombre?: string
          orden?: number
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subcategoria_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categoria"
            referencedColumns: ["id"]
          },
        ]
      }
      tipo_aviso: {
        Row: {
          activo: boolean
          codigo: string
          created_at: string
          duracion_dias: number
          id: number
          nombre: string
          orden: number
          precio_ars: number
          updated_at: string
        }
        Insert: {
          activo?: boolean
          codigo: string
          created_at?: string
          duracion_dias: number
          id?: never
          nombre: string
          orden?: number
          precio_ars: number
          updated_at?: string
        }
        Update: {
          activo?: boolean
          codigo?: string
          created_at?: string
          duracion_dias?: number
          id?: never
          nombre?: string
          orden?: number
          precio_ars?: number
          updated_at?: string
        }
        Relationships: []
      }
      waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          lang: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          lang?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          lang?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      consumir_limite: {
        Args: { p_accion: string; p_clave: string; p_maximo: number; p_ventana_segundos: number }
        Returns: { permitido: boolean; reintentar_en: number }[]
      }
      f_slug: { Args: { texto: string }; Returns: string }
      f_unaccent: { Args: { texto: string }; Returns: string }
      reiniciar_limite: { Args: { p_accion: string; p_clave: string }; Returns: undefined }
    }
    Enums: {
      publico_destino: "hogar" | "empresas" | "ambos"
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
      publico_destino: ["hogar", "empresas", "ambos"],
    },
  },
} as const
