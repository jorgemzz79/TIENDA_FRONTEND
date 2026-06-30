export type VentaTipoPago = 'EFECTIVO' | 'CREDITO' | 'TRANSFERENCIA' | 'TARJETA' | string;
export type VentaEstatus = 'PAGADA' | 'CANCELADA' | 'PENDIENTE' | string;

export interface VentaDetalle {
  id: number;
  venta_id: number;
  producto_id: number | null;
  descripcion: string;
  cantidad: string | number;
  precio_unitario: string | number;
  descuento: string | number;
  subtotal: string | number;
  total: string | number;
  estatus: string;
  created_at: string;
  updated_at: string;
}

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
  fecha_cancelacion?: string | null;
  cancelado_por_usuario_id?: number | null;
  motivo_cancelacion?: string | null;
  created_at: string;
  updated_at: string;
  detalles?: VentaDetalle[];

  usuario_nombre?: string;
  cliente_nombre?: string;
}

export interface VentaDetalleCreate {
  producto_id?: number | null;
  descripcion?: string | null;
  cantidad: number;
  precio_unitario?: number | null;
  descuento: number;
}

export interface VentaCreate {
  cliente_compra_id: number | null;
  cuenta_credito_id: number | null;
  tipo_pago: VentaTipoPago;
  total?: number | null;
  detalles?: VentaDetalleCreate[];
  observaciones: string;
  notas: string;
}

export interface VentaCancelarResponse extends Venta {}
