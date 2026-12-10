import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ErrorNotifierService } from './error-notifier.service';

describe('ErrorNotifierService', () => {
  let snackBar: { open: jest.Mock };
  let notifier: ErrorNotifierService;

  beforeEach(() => {
    snackBar = { open: jest.fn() };
    TestBed.configureTestingModule({
      providers: [{ provide: MatSnackBar, useValue: snackBar }],
    });
    notifier = TestBed.inject(ErrorNotifierService);
  });

  const top = { horizontalPosition: 'center', verticalPosition: 'top' };

  it('shows success messages at the top for 3 seconds', () => {
    notifier.success('Tag created successfully');

    expect(snackBar.open).toHaveBeenCalledWith(
      'Tag created successfully',
      'Close',
      { duration: 3000, ...top },
    );
  });

  it('shows error messages at the top for 5 seconds', () => {
    notifier.error('The record is in use');

    expect(snackBar.open).toHaveBeenCalledWith(
      'The record is in use',
      'Close',
      {
        duration: 5000,
        ...top,
      },
    );
  });

  it('uses the message of the backend, or a generic one', () => {
    notifier.show({ error: { message: 'Nick already taken' } });
    notifier.show({});

    expect(snackBar.open).toHaveBeenNthCalledWith(
      1,
      'Nick already taken',
      'Close',
      expect.anything(),
    );
    expect(snackBar.open).toHaveBeenNthCalledWith(
      2,
      'Something went wrong, try again',
      'Close',
      expect.anything(),
    );
  });
});
