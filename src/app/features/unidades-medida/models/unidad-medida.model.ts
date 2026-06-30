export type UnidadMedidaEstatus = 'ACTIVA' | 'INACTIVA';

export interface UnidadMedida {
  id: number;
  nombre: string;
  clave: string;
  permite_decimal: boolean;
  estatus: UnidadMedidaEstatus;
  created_at: string;
  updated_at: string;
}

export interface UnidadMedidaCreate {
  nombre: string;
  clave: string;
  permite_decimal: boolean;
  estatus: UnidadMedidaEstatus;
}

export interface UnidadMedidaUpdate {
  nombre?: string;
  clave?: string;
  permite_decimal?: boolean;
  estatus?: UnidadMedidaEstatus;
}

export interface UnidadMedidaDeleteResponse {
  message: string;
}
