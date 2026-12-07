import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { TagComponent } from './tag.component';
import { TagService } from '../../services/tag.service';
import { ErrorNotifierService } from '../../services/error-notifier.service';

describe('TagComponent delete', () => {
  it('shows the server message when the tag cannot be deleted', () => {
    const snackBar = { open: jest.fn() };
    const tagService = {
      getAllTags: () => of([]),
      deleteTag: () =>
        throwError(() => ({ error: { message: 'The record is in use' } })),
    };
    TestBed.configureTestingModule({
      providers: [{ provide: MatSnackBar, useValue: snackBar }],
    });
    const component = new TagComponent(
      TestBed.inject(ErrorNotifierService),
      tagService as unknown as TagService,
      { closeAll: jest.fn() } as unknown as MatDialog,
    );
    component.tagIdToDelete = 1;

    component.confirmDeleteTag();

    expect(snackBar.open).toHaveBeenCalledWith(
      'The record is in use',
      'Close',
      expect.anything(),
    );
  });
});
