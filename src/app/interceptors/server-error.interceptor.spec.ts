import { TestBed } from '@angular/core/testing';
import {
  HTTP_INTERCEPTORS,
  HttpClient,
  provideHttpClient,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ServerErrorInterceptor } from './server-error.interceptor';

describe('ServerErrorInterceptor', () => {
  const snackBar = { open: jest.fn() };
  let http: HttpClient;
  let backend: HttpTestingController;

  beforeEach(() => {
    snackBar.open.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        {
          provide: HTTP_INTERCEPTORS,
          useClass: ServerErrorInterceptor,
          multi: true,
        },
        { provide: MatSnackBar, useValue: snackBar },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  function failWith(status: number): void {
    http.get('/games').subscribe({ error: () => undefined });
    backend.expectOne('/games').flush({}, { status, statusText: 'Error' });
  }

  it('warns when the server fails', () => {
    failWith(500);

    expect(snackBar.open).toHaveBeenCalledTimes(1);
  });

  it('warns when the server cannot be reached', () => {
    http.get('/games').subscribe({ error: () => undefined });
    backend.expectOne('/games').error(new ProgressEvent('error'));

    expect(snackBar.open).toHaveBeenCalledWith(
      'Could not connect to the server',
      'Close',
      expect.anything(),
    );
  });

  it('leaves the other errors to each screen', () => {
    failWith(409);

    expect(snackBar.open).not.toHaveBeenCalled();
  });
});
