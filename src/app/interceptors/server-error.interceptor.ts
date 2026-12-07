import { Injectable } from '@angular/core';
import {
  HttpErrorResponse,
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { ErrorNotifierService } from '../services/error-notifier.service';

// Avisa cuando el back no responde o falla, en cualquier pantalla
@Injectable()
export class ServerErrorInterceptor implements HttpInterceptor {
  constructor(private errorNotifier: ErrorNotifierService) {}

  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler,
  ): Observable<HttpEvent<unknown>> {
    return next.handle(req).pipe(
      tap({
        error: (error: HttpErrorResponse) => {
          // status 0: no se pudo conectar. 500 o más: error del servidor
          if (error.status === 0) {
            this.errorNotifier.show({
              error: { message: 'Could not connect to the server' },
            });
          } else if (error.status >= 500) {
            this.errorNotifier.show(error);
          }
        },
      }),
    );
  }
}
