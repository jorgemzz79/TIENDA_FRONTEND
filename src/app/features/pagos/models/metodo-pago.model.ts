export interface MetodoPago {
  id: number;
  clave: string;
  nombre: string;
  aplica_en_caja: boolean;
  estatus?: string;
}