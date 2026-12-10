import { Component, TemplateRef, ViewChild, OnInit } from '@angular/core';
import { StudioService } from '../../services/studio.service';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Studio } from '../../model/studio.model';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { FormsModule } from '@angular/forms'; // Import FormsModule
import { MatTableModule } from '@angular/material/table'; // Import MatTableModule
import { MatSelectModule } from '@angular/material/select';
import { ErrorNotifierService } from '../../services/error-notifier.service';

@Component({
  selector: 'app-studio',
  standalone: true,
  imports: [
    CommonModule,
    MatPaginatorModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    FormsModule, // Add FormsModule here
    MatTableModule, // Add MatTableModule here
    MatSelectModule,
  ],
  providers: [MatDialog, StudioService],
  templateUrl: './studio.component.html',
  styleUrls: ['./studio.component.css'],
})
export class StudioComponent implements OnInit {
  studios: Studio[] = [];
  filteredStudios: Studio[] = [];
  paginatedStudios: Studio[] = [];
  displayedColumns: string[] = ['id', 'name', 'type', 'site', 'actions'];
  searchTerm = '';
  pageSize = 5;
  currentPage = 0;

  dialogForm: FormGroup;
  dialogMode: 'add' | 'edit' = 'add';
  currentStudioId: number | null = null;

  @ViewChild('dialogTemplate') dialogTemplate!: TemplateRef<unknown>;
  @ViewChild('deleteDialogTemplate')
  deleteDialogTemplate!: TemplateRef<unknown>;

  studioIdToDelete: number | null = null;
  studioToDelete = '';

  constructor(
    private errorNotifier: ErrorNotifierService,
    private studioService: StudioService,
    private dialog: MatDialog,
  ) {
    this.dialogForm = new FormGroup({
      name: new FormControl(''),
      type: new FormControl(''),
      site: new FormControl(''),
    });
  }

  ngOnInit(): void {
    this.loadStudios();
  }

  loadStudios(): void {
    this.studioService.getAllStudios().subscribe((studios) => {
      this.studios = studios;
      this.filteredStudios = studios;
      this.updatePaginatedStudios();
    });
  }

  filterStudios(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredStudios = this.studios.filter(
      (studio) =>
        studio.name.toLowerCase().includes(term) ||
        studio.site.toLowerCase().includes(term),
    );
    this.updatePaginatedStudios();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updatePaginatedStudios();
  }

  updatePaginatedStudios(): void {
    const startIndex = this.currentPage * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.paginatedStudios = this.filteredStudios.slice(startIndex, endIndex);
  }

  openAddDialog(): void {
    this.dialogMode = 'add';
    this.dialogForm.reset();
    this.dialog.open(this.dialogTemplate);
  }

  openEditDialog(studio: Studio): void {
    this.dialogMode = 'edit';
    this.currentStudioId = studio.id;
    this.dialogForm.setValue({
      name: studio.name,
      type: studio.type,
      site: studio.site,
    });
    this.dialog.open(this.dialogTemplate);
  }

  closeDialog(): void {
    this.dialog.closeAll();
  }

  saveDialog(): void {
    const studioData = this.dialogForm.value;
    if (this.dialogMode === 'add') {
      this.studioService
        .addStudio(studioData.name, studioData.type, studioData.site)
        .subscribe({
          next: () => {
            this.loadStudios();
            this.closeDialog();
            this.notifySaved();
          },
          error: (errorResponse) => {
            this.handleBackendError(errorResponse);
          },
        });
    } else if (this.dialogMode === 'edit' && this.currentStudioId !== null) {
      this.studioService
        .updateStudio(this.currentStudioId, studioData)
        .subscribe({
          next: () => {
            this.loadStudios();
            this.closeDialog();
            this.notifySaved();
          },
          error: (errorResponse) => {
            this.handleBackendError(errorResponse);
          },
        });
    }
  }

  // Aviso al guardar desde el diálogo de alta o edición
  private notifySaved(): void {
    this.errorNotifier.success(
      `Studio ${this.dialogMode === 'add' ? 'created' : 'updated'} successfully`,
    );
  }

  handleBackendError(errorResponse: { error: { message: string } }): void {
    if (errorResponse.error && errorResponse.error.message) {
      const errorMessage = errorResponse.error.message;
      console.error('Backend error:', errorMessage);

      // Map specific error messages to form fields
      if (errorMessage.toLocaleLowerCase().includes('name')) {
        this.dialogForm.get('name')?.setErrors({ backend: errorMessage });
      } else if (errorMessage.toLocaleLowerCase().includes('site')) {
        this.dialogForm.get('site')?.setErrors({ backend: errorMessage });
      } else if (errorMessage.toLocaleLowerCase().includes('type')) {
        this.dialogForm.get('type')?.setErrors({ backend: errorMessage });
      } else {
        // Handle unexpected errors
        this.errorNotifier.error(errorMessage);
      }
    }
  }

  openDeleteDialog(id: number): void {
    this.studioIdToDelete = id;
    this.studioToDelete = this.studios.find((f) => f.id === id)?.name || '';
    this.dialog.open(this.deleteDialogTemplate);
  }

  closeDeleteDialog(): void {
    this.dialog.closeAll();
    this.studioIdToDelete = null;
  }

  confirmDeleteStudio(): void {
    if (this.studioIdToDelete !== null) {
      this.studioService.deleteStudio(this.studioIdToDelete).subscribe({
        next: () => {
          this.loadStudios();
          this.closeDeleteDialog();
          this.errorNotifier.success('Studio deleted successfully');
        },
        error: (error) => {
          this.errorNotifier.show(error);
          this.closeDeleteDialog();
        },
      });
    }
  }
}
