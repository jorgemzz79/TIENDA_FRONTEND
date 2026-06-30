export type CuentaCreditoEstatus = 'ACTIVA' | 'SUSPENDIDA' | 'CERRADA' | string;

export interface CuentaCredito {
  id: number;
  titular_cliente_id: number;
  folio: string;
  limite_credito: string;
  plazo_dias: number;
  fecha_apertura: string;
  fecha_ultimo_abono: string | null;
  observaciones: string | null;
  estatus: CuentaCreditoEstatus;
  created_at: string;
  updated_at: string;
  usuario_autoriza_id: number;
}

export interface CuentaCreditoCreateDto {
  titular_cliente_id: number;
  limite_credito: number;
  plazo_dias: number;
  fecha_ultimo_abono: string | null;
  observaciones: string;
  estatus: CuentaCreditoEstatus;
  usuario_autoriza_id: number;
}

export interface CuentaCreditoUpdateDto {
  limite_credito: number;
  plazo_dias: number;
  fecha_ultimo_abono: string | null;
  observaciones: string;
  estatus: CuentaCreditoEstatus;
}

export interface CuentaCreditoSaldo {
  cuenta_id: number;
  folio: string;
  titular_cliente_id: number;
  titular: string;
  limite_credito: string;
  total_cargos: string;
  total_abonos: string;
  saldo_actual: string;
  credito_disponible: string;
  fecha_ultimo_abono: string | null;
  estatus: CuentaCreditoEstatus;
  observaciones?: string;
}

export interface CuentaCreditoSaldoListResponse {
  items: CuentaCreditoSaldo[];
  total: number;
}

export interface MovimientoCredito {
  id: number;
  fecha_movimiento: string;
  tipo_movimiento: string;
  naturaleza: string;
  referencia: string;
  cliente_nombre: string | null;
  cargo: string;
  abono: string;
  saldo_resultante: string;
  observaciones: string | null;
}

export interface CuentaCreditoMovimientosResponse {
  cuenta_id: number;
  folio: string;
  titular: string;
  saldo_actual: string;
  movimientos: MovimientoCredito[];
}

export interface CuentaCreditoDisponibleVenta {
  cliente_id: number;
  cliente_nombre: string;
  tiene_cuenta_credito: boolean;
  cuenta_credito_id: number | null;
  folio: string | null;
  relacion_cliente: string | null;
  titular_cliente_id: number | null;
  titular_nombre: string | null;
  puede_comprar: boolean;
  estatus_cuenta: string | null;
  limite_credito: string | number | null;
  saldo_actual: string | number | null;
  credito_disponible: string | number | null;
  venta_credito_permitida: boolean;
  motivo_no_permitida: string | null;
}