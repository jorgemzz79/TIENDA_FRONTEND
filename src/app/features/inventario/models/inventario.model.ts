export type TipoAjusteInventario = 'ENTRADA' | 'SALIDA';

export type TipoMovimientoInventario =
  | 'ENTRADA'
  | 'SALIDA'
  | 'AJUSTE_ENTRADA'
  | 'AJUSTE_SALIDA'
  | 'CANCELACION_ENTRADA'
  | 'CANCELACION_SALIDA';

export interface EntradaManualCreate {
  producto_id: number;
  cantidad: number;
  concepto: string;
  observaciones?: string | null;
}

export interface AjusteInventarioCreate {
  producto_id: number;
  tipo_ajuste: TipoAjusteInventario;
  cantidad: number;
  concepto: string;
  observaciones?: string | null;
}

export interface MovimientoInventario {
  id: number;
  producto_id: number;
  usuario_id: number;
  usuario_nombre?: string | null;
  usuario_username?: string | null;
  usuario_rol?: string | null;
  tipo_movimiento: TipoMovimientoInventario;
  origen_movimiento?: string | null;
  cantidad: number;
  existencia_anterior: number;
  existencia_nueva: number;
  referencia_tipo: string | null;
  referencia_id: number | null;
  concepto: string;
  observaciones: string | null;
  fecha_movimiento: string;
  created_at: string;
}

export interface InventarioSinControl {
  producto_id: number;
  controla_inventario: false;
  message: string;
}

export interface ExistenciaProducto {
  producto_id: number;
  codigo: string | null;
  nombre: string;
  controla_inventario: boolean;
  permite_venta_sin_stock: boolean;
  stock_actual: number;
  stock_minimo: number;
  unidad_medida_id: number;
  unidad_nombre: string;
  unidad_clave: string;
  permite_decimal: boolean;
}

export type MovimientoInventarioResult = MovimientoInventario | InventarioSinControl;
