import { AperturaCaja } from '../../aperturas-caja/models/apertura-caja.model';
import { Cliente } from '../../clientes/models/cliente.model';
import { Producto } from '../../productos/models/producto.model';

export type PosTipoPago = 'EFECTIVO' | 'CREDITO';
export type PosCarritoItemTipo = 'PRODUCTO' | 'LIBRE';

export interface PosCarritoItem {
  id: string;
  tipo: PosCarritoItemTipo;
  producto: Producto | null;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
}

export interface PosVentaDetallePreparada {
  producto_id: number | null;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
}

export interface PosVentaPreparada {
  apertura_caja_id: number;
  cliente_compra_id: number | null;
  cuenta_credito_id: number | null;
  tipo_pago: PosTipoPago;
  subtotal: number;
  descuento: number;
  total: number;
  detalles: PosVentaDetallePreparada[];
  observaciones: string;
  notas: string;
}

export interface PosEstadoCaptura {
  apertura: AperturaCaja;
  cliente: Cliente | null;
  carrito: PosCarritoItem[];
  ventaPreparada: PosVentaPreparada;
}
