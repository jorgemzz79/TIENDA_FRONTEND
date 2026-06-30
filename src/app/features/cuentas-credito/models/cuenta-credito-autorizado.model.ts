export type CuentaCreditoAutorizadoEstatus = 'ACTIVO' | 'INACTIVO' | string;

export interface CuentaCreditoAutorizado {
  id: number;
  cuenta_credito_id: number;
  cliente_id: number;
  cliente_nombre: string;
  parentesco_o_relacion: string;
  puede_comprar: boolean;
  puede_abonar: boolean;
  estatus: CuentaCreditoAutorizadoEstatus;
  fecha_alta: string;
  observaciones: string | null;
  created_at: string;
  updated_at: string;
}

export interface CuentaCreditoAutorizadoCreateDto {
  cliente_id: number;
  parentesco_o_relacion: string;
  puede_comprar: boolean;
  puede_abonar: boolean;
  estatus: CuentaCreditoAutorizadoEstatus;
  observaciones: string;
}