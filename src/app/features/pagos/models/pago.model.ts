export interface PagoCreate {
  apertura_caja_id: number | null;
  cuenta_credito_id: number;
  cliente_pago_id: number;
  metodo_pago_id: number;
  monto: number;
  observaciones: string;
}

export interface Pago {
  id: number;
  folio: string;
  apertura_caja_id: number | null;
  usuario_id: number;
  cuenta_credito_id: number;
  cliente_pago_id: number;
  metodo_pago_id: number;
  monto: string;
  fecha_pago: string;
  observaciones: string | null;
}

export interface PagoCancelarResponse extends Pago {}