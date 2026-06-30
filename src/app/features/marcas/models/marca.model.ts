export type MarcaEstatus = 'ACTIVA' | 'INACTIVA';

export interface Marca {
  id: number;
  nombre: string;
  descripcion: string | null;
  estatus: MarcaEstatus;
  created_at: string;
  updated_at: string;
}

export interface MarcaCreate {
  nombre: string;
  descripcion?: string;
  estatus: MarcaEstatus;
}

export interface MarcaUpdate {
  nombre?: string;
  descripcion?: string;
  estatus?: MarcaEstatus;
}

export interface MarcaDeleteResponse {
  message: string;
}
