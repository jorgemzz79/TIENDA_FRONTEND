export type ClienteEstatus = 'ACTIVO' | 'INACTIVO';

export interface Cliente {
  id: number;
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  telefono: string;
  telefono_alterno?: string;
  direccion?: string;
  referencia_domicilio?: string;
  ciudad?: string;
  notas?: string;
  estatus: ClienteEstatus;
  fecha_alta: string;
  created_at: string;
  updated_at: string;
}

export interface ClienteCreateDto {
  nombres: string;
  apellido_paterno: string;
  apellido_materno: string;
  telefono: string;
  telefono_alterno?: string;
  direccion?: string;
  referencia_domicilio?: string;
  ciudad?: string;
  notas?: string;
  estatus: ClienteEstatus;
}

export interface ClienteUpdateDto extends ClienteCreateDto {}