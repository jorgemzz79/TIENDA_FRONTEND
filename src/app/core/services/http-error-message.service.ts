import { HttpErrorResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class HttpErrorMessageService {
  obtenerMensaje(error: HttpErrorResponse, mensajeDefault: string): string {
    const backendError = error.error;
    const mensajeBackend = this.obtenerMensajeDesdeBackend(backendError);

    if (mensajeBackend) {
      return mensajeBackend;
    }

    if (error.message?.trim()) {
      return error.message;
    }

    return mensajeDefault;
  }

  private obtenerMensajeDesdeBackend(backendError: unknown): string {
    if (typeof backendError === 'string' && backendError.trim()) {
      return backendError;
    }

    if (Array.isArray(backendError)) {
      return this.formatearListaErrores(backendError);
    }

    if (!backendError || typeof backendError !== 'object') {
      return '';
    }

    if ('detail' in backendError) {
      const mensaje = this.obtenerMensajeDesdeValor(backendError.detail);

      if (mensaje) {
        return mensaje;
      }
    }

    if ('message' in backendError) {
      const mensaje = this.obtenerMensajeDesdeValor(backendError.message);

      if (mensaje) {
        return mensaje;
      }
    }

    if ('errors' in backendError) {
      return this.obtenerMensajeDesdeValor(backendError.errors);
    }

    return '';
  }

  private obtenerMensajeDesdeValor(valor: unknown): string {
    if (typeof valor === 'string' && valor.trim()) {
      return valor;
    }

    if (Array.isArray(valor)) {
      return this.formatearListaErrores(valor);
    }

    return '';
  }

  private formatearListaErrores(errores: unknown[]): string {
    return errores
      .map((item) => this.formatearDetalleError(item))
      .filter((mensaje) => mensaje.trim())
      .join(', ');
  }

  private formatearDetalleError(item: unknown): string {
    if (typeof item === 'string') {
      return item;
    }

    if (!item || typeof item !== 'object') {
      return String(item);
    }

    if ('msg' in item && typeof item.msg === 'string') {
      return item.msg;
    }

    if ('message' in item && typeof item.message === 'string') {
      return item.message;
    }

    return JSON.stringify(item);
  }
}
