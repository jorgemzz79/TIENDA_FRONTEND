export type ProductoEstatus = 'ACTIVO' | 'INACTIVO';

export interface Producto {
  id: number;
  codigo: string;
  codigo_barras: string | null;
  nombre: string;
  descripcion: string | null;
  categoria_id: number;
  marca_id: number | null;
  unidad_medida_id: number | null;
  precio_venta: number;
  costo_actual: number;
  stock_actual: number;
  stock_minimo: number;
  controla_inventario: boolean;
  permite_venta_sin_stock: boolean;
  estatus: ProductoEstatus;
  created_at: string;
  updated_at: string;
}

export interface ProductoCreate {
  codigo: string;
  codigo_barras?: string | null;
  nombre: string;
  descripcion?: string | null;
  categoria_id: number;
  marca_id?: number | null;
  unidad_medida_id: number;
  precio_venta: number;
  costo_actual: number;
  stock_minimo: number;
  controla_inventario: boolean;
  permite_venta_sin_stock: boolean;
  estatus: ProductoEstatus;
}

export interface ProductoUpdate {
  codigo?: string;
  codigo_barras?: string | null;
  nombre?: string;
  descripcion?: string | null;
  categoria_id?: number;
  marca_id?: number | null;
  unidad_medida_id?: number;
  precio_venta?: number;
  costo_actual?: number;
  stock_minimo?: number;
  controla_inventario?: boolean;
  permite_venta_sin_stock?: boolean;
  estatus?: ProductoEstatus;
}

export interface ProductoDeleteResponse {
  message: string;
}
