export interface Database {
  public: {
    Tables: {
      usuarios: {
        Row: {
          id: string;
          usuario: string;
          perfil: 'Administrador' | 'Tecnico' | 'Ventas';
          estado: string;
          created_at?: string;
        };
        Insert: {
          usuario: string;
          password?: string;
          perfil?: string;
          estado?: string;
        };
        Update: Partial<Database['public']['Tables']['usuarios']['Insert']>;
      };
      clientes: {
        Row: {
          id: string;
          dni: string;
          nombres: string;
          apellidos: string;
          direccion: string;
          distrito: string;
          telefono: string;
          estado_servicio: 'Activo' | 'Cortado' | 'Suspendido';
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['clientes']['Row'], 'id' | 'created_at'>;
        Update: Partial<Database['public']['Tables']['clientes']['Insert']>;
      };
      contratos: {
        Row: {
          id: string;
          id_cliente: string;
          plan_internet: string;
          fecha_inicio: string;
          estado: 'Vigente' | 'Suspendido' | 'Cancelado';
          monto_mensual: number;
        };
        Insert: Omit<Database['public']['Tables']['contratos']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['contratos']['Insert']>;
      };
      instalaciones: {
        Row: {
          id: string;
          id_cliente: string;
          fecha_programada: string;
          tecnico_asignado: string;
          observaciones: string | null;
          estado: 'Pendiente' | 'Completada' | 'Cancelada';
        };
        Insert: Omit<Database['public']['Tables']['instalaciones']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['instalaciones']['Insert']>;
      };
      pagos: {
        Row: {
          id: string;
          id_cliente: string;
          monto: number;
          fecha_pago: string;
          metodo: string;       
          estado_pago: string;  
        };
        Insert: Omit<Database['public']['Tables']['pagos']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['pagos']['Insert']>;
      };
      incidencias: {
        Row: {
          id: string;
          id_cliente: string;
          tipo_falla: string;
          descripcion: string;  
          fecha_reporte: string;
          estado: 'Abierto' | 'En Proceso' | 'Cerrado';
          prioridad: 'Baja' | 'Media' | 'Alta';
        };
        Insert: Omit<Database['public']['Tables']['incidencias']['Row'], 'id' | 'fecha_reporte'>;
        Update: Partial<Database['public']['Tables']['incidencias']['Insert']>;
      };
      acciones_preventivas: {
        Row: {
          id: string;
          id_incidencia: string;
          descripcion_accion: string;
          fecha_ejecucion: string;
          estado: string;   
        };
        Insert: Omit<Database['public']['Tables']['acciones_preventivas']['Row'], 'id'>;
        Update: Partial<Database['public']['Tables']['acciones_preventivas']['Insert']>;
      };
    };
    Views: {
      rep_incidencias_distrito: {
        Row: { distrito: string; total_fallas: number; };
      };
      rep_ingresos_mes: {
        Row: { mes: string; total: number; };
      };
      rep_morosos: {
        Row: {
          nombres: string;
          apellidos: string;
          telefono: string;
          plan_internet: string;  
          deuda_estimada: number;  
          ultimo_pago: string | null; 
        };
      };
      rep_instalaciones_tecnico: {
        Row: { tecnico_asignado: string; total: number; };
      };
      rep_ranking_planes: {
        Row: { plan_internet: string; cantidad: number; };
      };
    };
  };
}

export type Cliente = Database['public']['Tables']['clientes']['Row'];
export type Contrato = Database['public']['Tables']['contratos']['Row'];
export type Instalacion = Database['public']['Tables']['instalaciones']['Row'];
export type Pago = Database['public']['Tables']['pagos']['Row'];
export type Incidencia = Database['public']['Tables']['incidencias']['Row'];
export type AccionPreventiva = Database['public']['Tables']['acciones_preventivas']['Row'];
export type ReporteIncidenciasDistrito = Database['public']['Views']['rep_incidencias_distrito']['Row'];
export type ReporteRanking = Database['public']['Views']['rep_ranking_planes']['Row'];