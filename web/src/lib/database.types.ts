export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      assinaturas_push: {
        Row: {
          aparelho: string | null;
          auth: string;
          criado_em: string;
          endpoint: string;
          id: number;
          p256dh: string;
          perfil_id: string;
        };
        ComputedFields: never;
        Insert: {
          aparelho?: string | null;
          auth: string;
          criado_em?: string;
          endpoint: string;
          id?: never;
          p256dh: string;
          perfil_id: string;
        };
        Update: {
          aparelho?: string | null;
          auth?: string;
          criado_em?: string;
          endpoint?: string;
          id?: never;
          p256dh?: string;
          perfil_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assinaturas_push_perfil_id_fkey";
            columns: ["perfil_id"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
        ];
      };
      eventos: {
        Row: {
          alterado_por: string | null;
          atualizado_em: string | null;
          criado_em: string;
          criado_por: string | null;
          data: string;
          hora: string | null;
          id: number;
          observacao: string | null;
          titulo: string;
        };
        ComputedFields: never;
        Insert: {
          alterado_por?: string | null;
          atualizado_em?: string | null;
          criado_em?: string;
          criado_por?: string | null;
          data: string;
          hora?: string | null;
          id?: never;
          observacao?: string | null;
          titulo: string;
        };
        Update: {
          alterado_por?: string | null;
          atualizado_em?: string | null;
          criado_em?: string;
          criado_por?: string | null;
          data?: string;
          hora?: string | null;
          id?: never;
          observacao?: string | null;
          titulo?: string;
        };
        Relationships: [
          {
            foreignKeyName: "eventos_alterado_por_fkey";
            columns: ["alterado_por"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "eventos_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
        ];
      };
      mensagens: {
        Row: {
          autor: string | null;
          criado_em: string;
          foto: string | null;
          foto_altura: number | null;
          foto_largura: number | null;
          id: number;
          texto: string | null;
        };
        ComputedFields: never;
        Insert: {
          autor?: string | null;
          criado_em?: string;
          foto?: string | null;
          foto_altura?: number | null;
          foto_largura?: number | null;
          id?: never;
          texto?: string | null;
        };
        Update: {
          autor?: string | null;
          criado_em?: string;
          foto?: string | null;
          foto_altura?: number | null;
          foto_largura?: number | null;
          id?: never;
          texto?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "mensagens_autor_fkey";
            columns: ["autor"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
        ];
      };
      perfis: {
        Row: {
          criado_em: string;
          id: string;
          nome: string;
        };
        ComputedFields: never;
        Insert: {
          criado_em?: string;
          id: string;
          nome: string;
        };
        Update: {
          criado_em?: string;
          id?: string;
          nome?: string;
        };
        Relationships: [];
      };
      registros: {
        Row: {
          alterado_por: string | null;
          atualizado_em: string | null;
          criado_em: string;
          criado_por: string | null;
          descricao: string | null;
          fim: string | null;
          id: number;
          inicio: string;
          quantidade: Database["public"]["Enums"]["quantidade_refeicao"] | null;
          tipo: Database["public"]["Enums"]["tipo_registro"];
        };
        ComputedFields: never;
        Insert: {
          alterado_por?: string | null;
          atualizado_em?: string | null;
          criado_em?: string;
          criado_por?: string | null;
          descricao?: string | null;
          fim?: string | null;
          id?: never;
          inicio: string;
          quantidade?: Database["public"]["Enums"]["quantidade_refeicao"] | null;
          tipo: Database["public"]["Enums"]["tipo_registro"];
        };
        Update: {
          alterado_por?: string | null;
          atualizado_em?: string | null;
          criado_em?: string;
          criado_por?: string | null;
          descricao?: string | null;
          fim?: string | null;
          id?: never;
          inicio?: string;
          quantidade?: Database["public"]["Enums"]["quantidade_refeicao"] | null;
          tipo?: Database["public"]["Enums"]["tipo_registro"];
        };
        Relationships: [
          {
            foreignKeyName: "registros_alterado_por_fkey";
            columns: ["alterado_por"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "registros_criado_por_fkey";
            columns: ["criado_por"];
            isOneToOne: false;
            referencedRelation: "perfis";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      eh_da_familia: { Args: Record<PropertyKey, never>; Returns: boolean };
      registrar_aparelho: {
        Args: {
          p_aparelho?: string;
          p_auth: string;
          p_endpoint: string;
          p_p256dh: string;
        };
        Returns: undefined;
      };
      remover_aparelho: { Args: { p_endpoint: string }; Returns: undefined };
    };
    Enums: {
      quantidade_refeicao: "POUCO" | "REGULAR" | "MUITO";
      tipo_registro: "REFEICAO" | "SONO" | "ATIVIDADE";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      quantidade_refeicao: ["POUCO", "REGULAR", "MUITO"],
      tipo_registro: ["REFEICAO", "SONO", "ATIVIDADE"],
    },
  },
} as const;
