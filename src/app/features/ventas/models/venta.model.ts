export type VentaTipoPago = 'EFECTIVO' | 'CREDITO' | 'TRANSFERENCIA' | 'TARJETA' | string;
export type VentaEstatus = 'PAGADA' | 'CANCELADA' | 'PENDIENTE' | string;

export interface Venta {
  id: number;
  folio: string;
  apertura_caja_id: number;
  usuario_id: number;
  cliente_compra_id: number | null;
  cuenta_credito_id: number | null;
  tipo_pago: VentaTipoPago;
  subtotal: string | number;
  descuento: string | number;
  total: string | number;
  efectivo_recibido: string | number;
  cambio: string | number;
  estatus: VentaEstatus;
  notas: string | null;
  observaciones: string | null;
  fecha_venta: string;
  created_at: string;
  updated_at: string;

  usuario_nombre?: string;
  cliente_nombre?: string;
}

export interface VentaCreate {
  cliente_compra_id: number | null;
  cuenta_credito_id: number | null;
  tipo_pago: VentaTipoPago;
  total: number;
  observaciones: string;
  notas: string;
}

export interface VentaCancelarResponse extends Venta {}