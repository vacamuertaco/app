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
          condicion_iva: string | null
          creado_en: string
          cuit: string | null
          domicilio_fiscal: string | null
          email_consultas: string | null
          email_facturas: string | null
          facturacion_cuit: string | null
          facturacion_nombre: string | null
          id: string
          nombre_visible: string
          razon_social: string | null
          terminos_aceptados_en: string | null
          tipo: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          condicion_iva?: string | null
          creado_en?: string
          cuit?: string | null
          domicilio_fiscal?: string | null
          email_consultas?: string | null
          email_facturas?: string | null
          facturacion_cuit?: string | null
          facturacion_nombre?: string | null
          id: string
          nombre_visible: string
          razon_social?: string | null
          terminos_aceptados_en?: string | null
          tipo: string
          whatsapp?: string | null
        }
        Update: {
          actualizado_en?: string
          condicion_iva?: string | null
          creado_en?: string
          cuit?: string | null
          domicilio_fiscal?: string | null
          email_consultas?: string | null
          email_facturas?: string | null
          facturacion_cuit?: string | null
          facturacion_nombre?: string | null
          id?: string
          nombre_visible?: string
          razon_social?: string | null
          terminos_aceptados_en?: string | null
          tipo?: string
          whatsapp?: string | null
        }
        Relationships: []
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
          meta: NonNullable<Json>
          ocurrido_en: string
        }
        ComputedFields: never
        Insert: {
          accion: string
          actor_id?: string | null
          actor_rol?: string | null
          antes?: Json | null
          despues?: Json | null
          entidad: string
          entidad_id?: string | null
          id?: never
          meta?: NonNullable<Json>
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
          meta?: NonNullable<Json>
          ocurrido_en?: string
        }
        Relationships: []
      }
      aviso: {
        Row: {
          actualizado_en: string
          anunciante_id: string
          atributos: NonNullable<Json>
          busqueda: unknown
          categoria_id: number | null
          codigo: string | null
          contacto_email: string | null
          contacto_telefono: string | null
          creado_en: string
          descripcion_html: string | null
          descripcion_texto: string | null
          destaque_vence_en: string | null
          eliminado_en: string | null
          estado: Database["public"]["Enums"]["aviso_estado"]
          huella: string | null
          id: number
          localidad_id: number | null
          moderacion_motivo: string | null
          nombre_anunciante: string | null
          nombre_publico: string | null
          ocultar_anunciante: boolean
          pausada_por: string | null
          pausado_en: string | null
          pedir_cv: boolean
          precio_desde: number | null
          precio_desde_publico: number | null
          precio_hasta: number | null
          precio_hasta_publico: number | null
          precio_moneda: string
          precio_oculto: boolean
          provincia_id: number | null
          publicado_en: string | null
          recibir_email: boolean
          recibir_whatsapp: boolean
          redireccion_url: string | null
          renovado_en: string | null
          seccion_id: number
          slug: string | null
          tipo_aviso_id: number
          tipo_elegido_id: number | null
          tipo_snapshot: Json | null
          titulo: string | null
          vence_en: string | null
          vencimiento_avisado_en: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          anunciante_id?: string
          atributos?: NonNullable<Json>
          busqueda?: never
          categoria_id?: number | null
          codigo?: never
          contacto_email?: string | null
          contacto_telefono?: string | null
          creado_en?: string
          descripcion_html?: string | null
          descripcion_texto?: string | null
          destaque_vence_en?: string | null
          eliminado_en?: string | null
          estado?: Database["public"]["Enums"]["aviso_estado"]
          huella?: never
          id?: never
          localidad_id?: number | null
          moderacion_motivo?: string | null
          nombre_anunciante?: string | null
          nombre_publico?: never
          ocultar_anunciante?: boolean
          pausada_por?: string | null
          pausado_en?: string | null
          pedir_cv?: boolean
          precio_desde?: number | null
          precio_desde_publico?: never
          precio_hasta?: number | null
          precio_hasta_publico?: never
          precio_moneda?: string
          precio_oculto?: boolean
          provincia_id?: number | null
          publicado_en?: string | null
          recibir_email?: boolean
          recibir_whatsapp?: boolean
          redireccion_url?: string | null
          renovado_en?: string | null
          seccion_id: number
          slug?: string | null
          tipo_aviso_id?: number
          tipo_elegido_id?: number | null
          tipo_snapshot?: Json | null
          titulo?: string | null
          vence_en?: string | null
          vencimiento_avisado_en?: string | null
        }
        Update: {
          actualizado_en?: string
          anunciante_id?: string
          atributos?: NonNullable<Json>
          busqueda?: never
          categoria_id?: number | null
          codigo?: never
          contacto_email?: string | null
          contacto_telefono?: string | null
          creado_en?: string
          descripcion_html?: string | null
          descripcion_texto?: string | null
          destaque_vence_en?: string | null
          eliminado_en?: string | null
          estado?: Database["public"]["Enums"]["aviso_estado"]
          huella?: never
          id?: never
          localidad_id?: number | null
          moderacion_motivo?: string | null
          nombre_anunciante?: string | null
          nombre_publico?: never
          ocultar_anunciante?: boolean
          pausada_por?: string | null
          pausado_en?: string | null
          pedir_cv?: boolean
          precio_desde?: number | null
          precio_desde_publico?: never
          precio_hasta?: number | null
          precio_hasta_publico?: never
          precio_moneda?: string
          precio_oculto?: boolean
          provincia_id?: number | null
          publicado_en?: string | null
          recibir_email?: boolean
          recibir_whatsapp?: boolean
          redireccion_url?: string | null
          renovado_en?: string | null
          seccion_id?: number
          slug?: string | null
          tipo_aviso_id?: number
          tipo_elegido_id?: number | null
          tipo_snapshot?: Json | null
          titulo?: string | null
          vence_en?: string | null
          vencimiento_avisado_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aviso_anunciante_id_fkey"
            columns: ["anunciante_id"]
            isOneToOne: false
            referencedRelation: "anunciante"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categoria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_localidad_id_fkey"
            columns: ["localidad_id"]
            isOneToOne: false
            referencedRelation: "localidad"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_provincia_id_fkey"
            columns: ["provincia_id"]
            isOneToOne: false
            referencedRelation: "provincia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "seccion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_tipo_aviso_id_fkey"
            columns: ["tipo_aviso_id"]
            isOneToOne: false
            referencedRelation: "tipo_aviso"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_tipo_elegido_id_fkey"
            columns: ["tipo_elegido_id"]
            isOneToOne: false
            referencedRelation: "tipo_aviso"
            referencedColumns: ["id"]
          },
        ]
      }
      aviso_pregunta: {
        Row: {
          aviso_id: number
          creado_en: string
          id: number
          orden: number
          texto: string
        }
        ComputedFields: never
        Insert: {
          aviso_id: number
          creado_en?: string
          id?: never
          orden: number
          texto: string
        }
        Update: {
          aviso_id?: number
          creado_en?: string
          id?: never
          orden?: number
          texto?: string
        }
        Relationships: [
          {
            foreignKeyName: "aviso_pregunta_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_pregunta_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso_publico"
            referencedColumns: ["id"]
          },
        ]
      }
      aviso_vista: {
        Row: {
          aviso_id: number
          creado_en: string
          id: number
        }
        ComputedFields: never
        Insert: {
          aviso_id: number
          creado_en?: string
          id?: never
        }
        Update: {
          aviso_id?: number
          creado_en?: string
          id?: never
        }
        Relationships: [
          {
            foreignKeyName: "aviso_vista_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_vista_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso_publico"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
      configuracion: {
        Row: {
          actualizado_en: string
          destacado_duracion_dias: number
          id: boolean
          limite_avisos_diarios: number | null
          premium_duracion_dias: number
          simple_duracion_dias: number
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          destacado_duracion_dias?: number
          id?: boolean
          limite_avisos_diarios?: number | null
          premium_duracion_dias?: number
          simple_duracion_dias?: number
        }
        Update: {
          actualizado_en?: string
          destacado_duracion_dias?: number
          id?: boolean
          limite_avisos_diarios?: number | null
          premium_duracion_dias?: number
          simple_duracion_dias?: number
        }
        Relationships: []
      }
      consulta_sitio: {
        Row: {
          codigo: string | null
          codigo_aviso: string | null
          creado_en: string
          email: string
          id: number
          mensaje: string
          motivo: string
          nombre: string
        }
        Insert: {
          codigo?: string | null
          codigo_aviso?: string | null
          creado_en?: string
          email: string
          id?: never
          mensaje: string
          motivo: string
          nombre: string
        }
        Update: {
          codigo?: string | null
          codigo_aviso?: string | null
          creado_en?: string
          email?: string
          id?: never
          mensaje?: string
          motivo?: string
          nombre?: string
        }
        Relationships: []
      }
      contacto: {
        Row: {
          anunciante_id: string
          aviso_id: number
          creado_en: string
          cv_bytes: number | null
          cv_nombre: string | null
          cv_ruta: string | null
          email: string
          estado: string
          huella_mensaje: string | null
          id: number
          medio: string
          mensaje: string | null
          nombre: string
          telefono: string | null
        }
        ComputedFields: never
        Insert: {
          anunciante_id: string
          aviso_id: number
          creado_en?: string
          cv_bytes?: number | null
          cv_nombre?: string | null
          cv_ruta?: string | null
          email: string
          estado?: string
          huella_mensaje?: string | null
          id?: never
          medio: string
          mensaje?: string | null
          nombre: string
          telefono?: string | null
        }
        Update: {
          anunciante_id?: string
          aviso_id?: number
          creado_en?: string
          cv_bytes?: number | null
          cv_nombre?: string | null
          cv_ruta?: string | null
          email?: string
          estado?: string
          huella_mensaje?: string | null
          id?: never
          medio?: string
          mensaje?: string | null
          nombre?: string
          telefono?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacto_anunciante_id_fkey"
            columns: ["anunciante_id"]
            isOneToOne: false
            referencedRelation: "anunciante"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacto_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacto_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso_publico"
            referencedColumns: ["id"]
          },
        ]
      }
      contacto_respuesta: {
        Row: {
          contacto_id: number
          creado_en: string
          orden: number
          pregunta: string
          pregunta_id: number | null
          respuesta: boolean
        }
        ComputedFields: never
        Insert: {
          contacto_id: number
          creado_en?: string
          orden: number
          pregunta: string
          pregunta_id?: number | null
          respuesta: boolean
        }
        Update: {
          contacto_id?: number
          creado_en?: string
          orden?: number
          pregunta?: string
          pregunta_id?: number | null
          respuesta?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "contacto_respuesta_contacto_id_fkey"
            columns: ["contacto_id"]
            isOneToOne: false
            referencedRelation: "contacto"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacto_respuesta_pregunta_id_fkey"
            columns: ["pregunta_id"]
            isOneToOne: false
            referencedRelation: "aviso_pregunta"
            referencedColumns: ["id"]
          },
        ]
      }
      empresa: {
        Row: {
          actualizado_en: string
          anios_en_la_zona: number | null
          anunciante_id: string
          creado_en: string
          descripcion: string | null
          direccion: string | null
          localidad_id: number | null
          logo_url: string | null
          nombre: string
          personal: string | null
          sitio_web: string | null
          verificacion_estado: string
          verificacion_solicitada_en: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          anios_en_la_zona?: number | null
          anunciante_id: string
          creado_en?: string
          descripcion?: string | null
          direccion?: string | null
          localidad_id?: number | null
          logo_url?: string | null
          nombre: string
          personal?: string | null
          sitio_web?: string | null
          verificacion_estado?: string
          verificacion_solicitada_en?: string | null
        }
        Update: {
          actualizado_en?: string
          anios_en_la_zona?: number | null
          anunciante_id?: string
          creado_en?: string
          descripcion?: string | null
          direccion?: string | null
          localidad_id?: number | null
          logo_url?: string | null
          nombre?: string
          personal?: string | null
          sitio_web?: string | null
          verificacion_estado?: string
          verificacion_solicitada_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "empresa_anunciante_id_fkey"
            columns: ["anunciante_id"]
            isOneToOne: true
            referencedRelation: "anunciante"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "empresa_localidad_id_fkey"
            columns: ["localidad_id"]
            isOneToOne: false
            referencedRelation: "localidad"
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
          metadata: NonNullable<Json>
          orden: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          clave: string
          created_at?: string
          etiqueta: string
          id?: never
          lista: string
          metadata?: NonNullable<Json>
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
          metadata?: NonNullable<Json>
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
        ComputedFields: never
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
      nota: {
        Row: {
          actualizado_en: string
          autor: string | null
          bajada: string | null
          creado_en: string
          cuerpo_html: string | null
          destacada: boolean
          estado: string
          fuente_nombre: string | null
          fuente_url: string | null
          id: number
          imagen_alt: string | null
          imagen_credito: string | null
          imagen_meta: Json | null
          imagen_url: string | null
          localidad_id: number | null
          orden_home: number | null
          primera_publicacion_en: string | null
          publicada_en: string | null
          seccion_id: number | null
          slug: string
          titulo: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          autor?: string | null
          bajada?: string | null
          creado_en?: string
          cuerpo_html?: string | null
          destacada?: boolean
          estado?: string
          fuente_nombre?: string | null
          fuente_url?: string | null
          id?: never
          imagen_alt?: string | null
          imagen_credito?: string | null
          imagen_meta?: Json | null
          imagen_url?: string | null
          localidad_id?: number | null
          orden_home?: number | null
          primera_publicacion_en?: string | null
          publicada_en?: string | null
          seccion_id?: number | null
          slug: string
          titulo: string
        }
        Update: {
          actualizado_en?: string
          autor?: string | null
          bajada?: string | null
          creado_en?: string
          cuerpo_html?: string | null
          destacada?: boolean
          estado?: string
          fuente_nombre?: string | null
          fuente_url?: string | null
          id?: never
          imagen_alt?: string | null
          imagen_credito?: string | null
          imagen_meta?: Json | null
          imagen_url?: string | null
          localidad_id?: number | null
          orden_home?: number | null
          primera_publicacion_en?: string | null
          publicada_en?: string | null
          seccion_id?: number | null
          slug?: string
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "nota_localidad_id_fkey"
            columns: ["localidad_id"]
            isOneToOne: false
            referencedRelation: "localidad"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "nota_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "seccion"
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
        ComputedFields: never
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
      reporte_aviso: {
        Row: {
          aviso_id: number
          cerrado_en: string | null
          cerrado_por: string | null
          codigo: string
          creado_en: string
          descripcion: string | null
          email: string | null
          estado: string
          huella: string | null
          id: number
          motivo: string
          repetido_de: number | null
        }
        ComputedFields: never
        Insert: {
          aviso_id: number
          cerrado_en?: string | null
          cerrado_por?: string | null
          codigo?: never
          creado_en?: string
          descripcion?: string | null
          email?: string | null
          estado?: string
          huella?: never
          id?: never
          motivo: string
          repetido_de?: number | null
        }
        Update: {
          aviso_id?: number
          cerrado_en?: string | null
          cerrado_por?: string | null
          codigo?: never
          creado_en?: string
          descripcion?: string | null
          email?: string | null
          estado?: string
          huella?: never
          id?: never
          motivo?: string
          repetido_de?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "reporte_aviso_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reporte_aviso_aviso_id_fkey"
            columns: ["aviso_id"]
            isOneToOne: false
            referencedRelation: "aviso_publico"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reporte_aviso_repetido_de_fkey"
            columns: ["repetido_de"]
            isOneToOne: false
            referencedRelation: "reporte_aviso"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
      seccion_campo: {
        Row: {
          activo: boolean
          clave: string
          exime_ubicacion: string | null
          id: number
          lista: string | null
          max_items: number | null
          max_largo: number | null
          max_valor: number | null
          min_valor: number | null
          obligatorio: boolean
          orden: number
          seccion_id: number
          tipo: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          clave: string
          exime_ubicacion?: string | null
          id?: never
          lista?: string | null
          max_items?: number | null
          max_largo?: number | null
          max_valor?: number | null
          min_valor?: number | null
          obligatorio?: boolean
          orden?: number
          seccion_id: number
          tipo: string
        }
        Update: {
          activo?: boolean
          clave?: string
          exime_ubicacion?: string | null
          id?: never
          lista?: string | null
          max_items?: number | null
          max_largo?: number | null
          max_valor?: number | null
          min_valor?: number | null
          obligatorio?: boolean
          orden?: number
          seccion_id?: number
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "seccion_campo_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "seccion"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
          duracion_config: string | null
          duracion_dias: number
          id: number
          nombre: string
          orden: number
          precio_ars: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          codigo: string
          created_at?: string
          duracion_config?: string | null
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
          duracion_config?: string | null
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
        ComputedFields: never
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
      aviso_publico: {
        Row: {
          actualizado_en: string | null
          atributos: Json | null
          busqueda: unknown
          categoria_id: number | null
          codigo: string | null
          descripcion_html: string | null
          descripcion_texto: string | null
          destaque_vence_en: string | null
          id: number | null
          localidad_id: number | null
          nombre_publico: string | null
          ocultar_anunciante: boolean | null
          pedir_cv: boolean | null
          precio_desde: number | null
          precio_hasta: number | null
          precio_moneda: string | null
          precio_oculto: boolean | null
          provincia_id: number | null
          publicado_en: string | null
          redireccion_url: string | null
          seccion_id: number | null
          slug: string | null
          tipo_aviso_id: number | null
          titulo: string | null
          vence_en: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string | null
          atributos?: Json | null
          busqueda?: unknown
          categoria_id?: number | null
          codigo?: string | null
          descripcion_html?: string | null
          descripcion_texto?: string | null
          destaque_vence_en?: string | null
          id?: number | null
          localidad_id?: number | null
          nombre_publico?: string | null
          ocultar_anunciante?: boolean | null
          pedir_cv?: boolean | null
          precio_desde?: number | null
          precio_hasta?: number | null
          precio_moneda?: string | null
          precio_oculto?: boolean | null
          provincia_id?: number | null
          publicado_en?: string | null
          redireccion_url?: string | null
          seccion_id?: number | null
          slug?: string | null
          tipo_aviso_id?: number | null
          titulo?: string | null
          vence_en?: string | null
        }
        Update: {
          actualizado_en?: string | null
          atributos?: Json | null
          busqueda?: unknown
          categoria_id?: number | null
          codigo?: string | null
          descripcion_html?: string | null
          descripcion_texto?: string | null
          destaque_vence_en?: string | null
          id?: number | null
          localidad_id?: number | null
          nombre_publico?: string | null
          ocultar_anunciante?: boolean | null
          pedir_cv?: boolean | null
          precio_desde?: number | null
          precio_hasta?: number | null
          precio_moneda?: string | null
          precio_oculto?: boolean | null
          provincia_id?: number | null
          publicado_en?: string | null
          redireccion_url?: string | null
          seccion_id?: number | null
          slug?: string | null
          tipo_aviso_id?: number | null
          titulo?: string | null
          vence_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "aviso_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categoria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_localidad_id_fkey"
            columns: ["localidad_id"]
            isOneToOne: false
            referencedRelation: "localidad"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_provincia_id_fkey"
            columns: ["provincia_id"]
            isOneToOne: false
            referencedRelation: "provincia"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_seccion_id_fkey"
            columns: ["seccion_id"]
            isOneToOne: false
            referencedRelation: "seccion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aviso_tipo_aviso_id_fkey"
            columns: ["tipo_aviso_id"]
            isOneToOne: false
            referencedRelation: "tipo_aviso"
            referencedColumns: ["id"]
          },
        ]
      }
      interesado: {
        Row: {
          aviso_codigo: string | null
          aviso_id: number | null
          aviso_titulo: string | null
          creado_en: string | null
          cv_bytes: number | null
          cv_nombre: string | null
          email: string | null
          estado: string | null
          id: number | null
          medio: string | null
          mensaje: string | null
          nombre: string | null
          seccion_id: number | null
          telefono: string | null
          tiene_cv: boolean | null
        }
        Relationships: []
      }
    }
    Functions: {
      aviso_actor: { Args: Record<PropertyKey, never>; Returns: string }
      aviso_atributos_error: {
        Args: { p_atributos: Json; p_publicar: boolean; p_seccion: number }
        Returns: string
      }
      aviso_slug: {
        Args: { p_id: number; p_localidad: string; p_titulo: string }
        Returns: string
      }
      aviso_texto_plano: { Args: { p_html: string }; Returns: string }
      aviso_tipo_inicial: { Args: Record<PropertyKey, never>; Returns: number }
      aviso_transicion_permitida: {
        Args: {
          p_a: Database["public"]["Enums"]["aviso_estado"]
          p_actor: string
          p_de: Database["public"]["Enums"]["aviso_estado"]
        }
        Returns: boolean
      }
      avisos_candidatos: {
        Args: {
          p_categoria_ids: number[]
          p_categoria_ids_consulta: number[]
          p_consulta: unknown
          p_experiencia: string[]
          p_fecha: string
          p_hoy: string
          p_jornada: string[]
          p_localidad_ids: number[]
          p_presencialidad: string[]
          p_regimen: string[]
          p_seccion_id: number
          p_sin_localidad: boolean
          p_tipo_ids: number[]
        }
        Returns: {
          actualizado_en: string
          atributos: Json
          categoria_id: number
          codigo: string
          f_15: boolean
          f_30: boolean
          f_7: boolean
          f_ayer: boolean
          f_hoy: boolean
          id: number
          localidad_id: number
          m_experiencia: boolean
          m_fecha: boolean
          m_jornada: boolean
          m_localidad: boolean
          m_presencialidad: boolean
          m_regimen: boolean
          m_rubro: boolean
          m_tipo: boolean
          nombre_publico: string
          ocultar_anunciante: boolean
          precio_desde: number
          precio_hasta: number
          precio_moneda: string
          precio_oculto: boolean
          provincia_id: number
          publicado_en: string
          rango: number
          salario: number
          slug: string
          tipo_aviso_id: number
          titulo: string
        }[]
      }
      bo_cambiar_vigencia_simple: {
        Args: { p_actor: string; p_dias: number }
        Returns: Json
      }
      bo_contar_reportes_abiertos: { Args: Record<PropertyKey, never>; Returns: number }
      bo_descartar_reporte: { Args: { p_reporte_id: number }; Returns: Json }
      bo_despublicar_nota: {
        Args: { p_actor: string; p_id: number }
        Returns: Json
      }
      bo_eliminar_nota: { Args: { p_actor: string; p_id: number }; Returns: Json }
      bo_guardar_nota: {
        Args: { p_actor: string; p_datos: Json; p_id: number }
        Returns: Json
      }
      bo_listar_avisos: {
        Args: {
          p_cursor_id?: number
          p_estado?: string
          p_limite?: number
          p_q?: string
          p_sentido?: string
        }
        Returns: {
          antes: number
          anunciante: string
          codigo: string
          creado_en: string
          descripcion: string
          email: string
          estado: string
          historial: Json
          id: number
          interesados: number
          localidad: string
          moderacion_motivo: string
          pausada_por: string
          provincia: string
          provincia_slug: string
          publicado_en: string
          reportes_abiertos: number
          seccion: string
          seccion_slug: string
          slug: string
          tipo_codigo: string
          tipo_nombre: string
          titulo: string
          total: number
          vence_en: string
          vistas: number
        }[]
      }
      bo_listar_notas: {
        Args: {
          p_actor: string
          p_cursor_actualizado: string
          p_cursor_id: number
          p_estado: string
          p_limite: number
          p_q: string
          p_seccion_id: number
          p_sentido: string
        }
        Returns: {
          actualizado_en: string
          antes: number
          creado_en: string
          destacada: boolean
          estado: string
          fuente_nombre: string
          id: number
          orden_home: number
          publicada_en: string
          seccion_id: number
          slug: string
          titulo: string
          total: number
        }[]
      }
      bo_listar_reportes: {
        Args: {
          p_cursor_id?: number
          p_estado?: string
          p_limite?: number
          p_motivo?: string
          p_q?: string
          p_sentido?: string
        }
        Returns: {
          antes: number
          aviso_codigo: string
          aviso_estado: string
          aviso_id: number
          aviso_titulo: string
          codigo: string
          creado_en: string
          descripcion: string
          email: string
          estado: string
          id: number
          motivo: string
          reportes_abiertos: number
          total: number
        }[]
      }
      bo_moderar_aviso: {
        Args: {
          p_accion: string
          p_aviso_id: number
          p_motivo: string
          p_reporte_id?: number
        }
        Returns: Json
      }
      bo_publicar_nota: { Args: { p_actor: string; p_id: number }; Returns: Json }
      bo_vigencia_simple: { Args: { p_actor: string }; Returns: Json }
      bo_vista_previa_vigencia_simple: {
        Args: { p_actor: string; p_dias: number }
        Returns: Json
      }
      consulta_busqueda: { Args: { p_q: string }; Returns: unknown }
      consumir_limite: {
        Args: {
          p_accion: string
          p_clave: string
          p_maximo: number
          p_ventana_segundos: number
        }
        Returns: {
          permitido: boolean
          reintentar_en: number
        }[]
      }
      consulta_sitio_crear: {
        Args: {
          p_codigo_aviso: string
          p_email: string
          p_mensaje: string
          p_motivo: string
          p_nombre: string
        }
        Returns: {
          codigo: string
          resultado: string
        }[]
      }
      contacto_crear: {
        Args: {
          p_aviso_id: number
          p_cv_bytes?: number | null
          p_cv_nombre?: string | null
          p_cv_ruta?: string | null
          p_email: string
          p_huella_mensaje?: string | null
          p_medio: string
          p_mensaje?: string | null
          p_nombre: string
          p_respuestas?: Json
          p_telefono?: string | null
          p_tope_confirmaciones?: number | null
          p_ventana_confirmaciones?: number
        }
        Returns: {
          confirmacion: boolean
          contacto_id: number
          resultado: string
        }[]
      }
      contacto_cambiar_estado: {
        Args: { p_contacto_id: number; p_estado: string }
        Returns: string
      }
      contacto_cv_ruta: { Args: { p_contacto_id: number }; Returns: string }
      contar_avisos_publicos: {
        Args: Record<PropertyKey, never>
        Returns: {
          cantidad: number
          seccion: string
        }[]
      }
      interesados_buscar: {
        Args: {
          p_aviso?: number | null
          p_cursor_creado?: string | null
          p_cursor_id?: number | null
          p_estado?: string | null
          p_limite?: number
          p_q?: string | null
          p_seccion?: number | null
        }
        Returns: {
          aviso_codigo: string | null
          aviso_id: number | null
          aviso_titulo: string | null
          creado_en: string | null
          cv_bytes: number | null
          cv_nombre: string | null
          email: string | null
          estado: string | null
          id: number | null
          medio: string | null
          mensaje: string | null
          nombre: string | null
          seccion_id: number | null
          telefono: string | null
          tiene_cv: boolean | null
        }[]
      }
      interesados_contar: {
        Args: {
          p_aviso?: number | null
          p_estado?: string | null
          p_q?: string | null
          p_seccion?: number | null
        }
        Returns: number
      }
      email_con_rol_bo: { Args: { p_email: string }; Returns: boolean }
      email_cola_archivar: { Args: { p_msg_id: number }; Returns: boolean }
      email_cola_borrar: { Args: { p_msg_id: number }; Returns: boolean }
      email_cola_leer: {
        Args: { p_cantidad?: number; p_segundos?: number }
        Returns: {
          datos: Json
          intentos: number
          msg_id: number
          tipo: string
        }[]
      }
      f_slug: { Args: { texto: string }; Returns: string }
      f_unaccent: { Args: { texto: string }; Returns: string }
      facetas_avisos: {
        Args: { p_filtros?: Json; p_q?: string; p_seccion: string }
        Returns: {
          cantidad: number
          faceta: string
          valor: string
        }[]
      }
      filtro_valores: { Args: { p_valor: Json }; Returns: string[] }
      filtros_resueltos: {
        Args: { p_filtros: Json; p_q: string; p_seccion: string }
        Returns: {
          categoria_ids: number[]
          categoria_ids_consulta: number[]
          consulta: unknown
          experiencia: string[]
          fecha: string
          hoy: string
          jornada: string[]
          localidad_ids: number[]
          presencialidad: string[]
          regimen: string[]
          seccion_id: number
          sin_localidad: boolean
          tipo_ids: number[]
        }[]
      }
      intentos_restantes: {
        Args: {
          p_accion: string
          p_clave: string
          p_maximo: number
          p_ventana_segundos: number
        }
        Returns: number
      }
      listar_avisos: {
        Args: {
          p_cursor?: string
          p_filtros?: Json
          p_limite?: number
          p_orden?: string
          p_q?: string
          p_seccion: string
        }
        Returns: {
          id: number
          codigo: string
          slug: string
          titulo: string
          categoria_id: number
          localidad_id: number
          provincia_id: number
          precio_moneda: string
          precio_desde: number
          precio_hasta: number
          precio_oculto: boolean
          nombre_publico: string
          ocultar_anunciante: boolean
          atributos: Json
          tipo_aviso_id: number
          publicado_en: string
          actualizado_en: string
          cursor: string
        }[]
      }
      logos_de_avisos: {
        Args: { p_ids: number[] }
        Returns: {
          aviso_id: number
          logo_url: string
        }[]
      }
      mi_rol_bo: { Args: Record<PropertyKey, never>; Returns: string }
      mi_rol_bo_sin_mfa: { Args: Record<PropertyKey, never>; Returns: string }
      registrar_vista_aviso: { Args: { p_aviso_id: number }; Returns: boolean }
      reiniciar_limite: {
        Args: { p_accion: string; p_clave: string }
        Returns: undefined
      }
      reporte_aviso_crear: {
        Args: {
          p_aviso_id: number
          p_descripcion: string
          p_email: string
          p_motivo: string
        }
        Returns: {
          codigo: string
          resultado: string
        }[]
      }
      simple_dias_aviso_previo: { Args: Record<PropertyKey, never>; Returns: number }
      solicitar_verificacion_empresa: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
    
    }
    Enums: {
      aviso_estado: "borrador" | "activa" | "pausada" | "vencida" | "eliminada"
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
      aviso_estado: ["borrador", "activa", "pausada", "vencida", "eliminada"],
      publico_destino: ["hogar", "empresas", "ambos"],
    },
  },
} as const
