export interface AperturaCaja {
  id: number;
  caja_id: number;
  usuario_apertura_id: number;
  usuario_cierre_id: number | null;
  fecha_apertura: string;
  fecha_cierre: string | null;
  monto_inicial: string;
  monto_final_declarado: string | null;
  monto_final_calculado: string | null;
  diferencia: string | null;
  estatus: string;
  observaciones_apertura: string | null;
  observaciones_cierre: string | null;
}

export interface AperturaCajaAbrirRequest {
  caja_id: number;
  monto_inicial: number;
  observaciones_apertura: string;
}

export interface AperturaCajaCerrarRequest {
  monto_final_declarado: number;
  observaciones_cierre: string;
}

export interface ResumenOperativoCaja {
  ventas_contado: string;
  ventas_credito: string;
  abonos_efectivo: string;
  otros_ingresos: string;
  egresos: string;
  ajustes: string;
  monto_esperado_caja: string;
}

export interface AperturaCajaDetalle {
  id: number;
  caja_id: number;
  caja_nombre: string;
  usuario_apertura_id: number;
  usuario_apertura_nombre: string;
  usuario_cierre_id: number | null;
  usuario_cierre_nombre: string | null;
  fecha_apertura: string;
  fecha_cierre: string | null;
  monto_inicial: string;
  monto_final_declarado: string | null;
  monto_final_calculado: string | null;
  diferencia: string | null;
  estatus: string;
  observaciones_apertura: string | null;
  observaciones_cierre: string | null;
  resumen: ResumenOperativoCaja;
}

export interface AperturaCajaListadoItem {
  id: number;
  caja_id: number;
  caja_nombre: string;
  usuario_apertura_id: number;
  usuario_apertura_nombre: string;
  usuario_cierre_id: number | null;
  usuario_cierre_nombre: string | null;
  fecha_apertura: string;
  fecha_cierre: string | null;
  monto_inicial: string;
  monto_final_declarado: string | null;
  monto_final_calculado: string | null;
  diferencia: string | null;
  estatus: string;
  ventas_contado: string;
  ventas_credito: string;
  abonos_efectivo: string;
  otros_ingresos: string;
  egresos: string;
  ajustes: string;
  monto_esperado_caja: string;
}

export interface AperturaCajaListadoResponse {
  items: AperturaCajaListadoItem[];
  total: number;
}