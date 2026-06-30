export interface Caja {
  id: number;
  nombre: string;
  descripcion: string | null;
  estatus: string;
  created_at: string;
  updated_at: string;
}

export interface CajaCreate {
  nombre: string;
  descripcion: string;
}

export interface CajaUpdate {
  nombre: string;
  descripcion: string;
}

export interface CajaCambiarEstatus {
  estatus: 'ACTIVA' | 'INACTIVA';
}