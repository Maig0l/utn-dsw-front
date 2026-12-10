import { Component, OnInit, TemplateRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';
import { User } from '../../model/user.model';
import { LoginService } from '../../services/auth/login.service';
import { UserService } from '../../services/user.service';
import { ErrorNotifierService } from '../../services/error-notifier.service';

// Pantalla de administración de usuarios (sólo ADMIN): listar, dar/quitar ADMIN y dar de baja
@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatPaginatorModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatTooltipModule,
  ],
  providers: [MatDialog],
  templateUrl: './users.component.html',
  styleUrls: ['./users.component.css'],
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  filteredUsers: User[] = [];
  paginatedUsers: User[] = [];
  displayedColumns: string[] = ['id', 'nick', 'email', 'role', 'actions'];
  searchTerm = '';
  pageSize = 5;
  currentPage = 0;

  // Id del admin logueado: no puede cambiarse el rol ni borrarse a sí mismo
  currentUserId: number;

  @ViewChild('deleteDialogTemplate')
  deleteDialogTemplate!: TemplateRef<unknown>;
  userToDelete: User | null = null;

  constructor(
    private userService: UserService,
    private loginService: LoginService,
    private dialog: MatDialog,
    private errorNotifier: ErrorNotifierService,
  ) {
    this.currentUserId = this.loginService.currentUserData.id;
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.filterUsers();
      },
      error: (e) => this.showError(e),
    });
  }

  filterUsers(): void {
    const term = this.searchTerm.toLowerCase();
    this.filteredUsers = this.users.filter(
      (user) =>
        user.nick.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term),
    );
    this.updatePaginatedUsers();
  }

  onPageChange(event: PageEvent): void {
    this.pageSize = event.pageSize;
    this.currentPage = event.pageIndex;
    this.updatePaginatedUsers();
  }

  updatePaginatedUsers(): void {
    const startIndex = this.currentPage * this.pageSize;
    this.paginatedUsers = this.filteredUsers.slice(
      startIndex,
      startIndex + this.pageSize,
    );
  }

  isSelf(user: User): boolean {
    return user.id === this.currentUserId;
  }

  toggleAdmin(user: User): void {
    this.userService.changeRole(user.id, !user.is_admin).subscribe({
      next: () => {
        this.loadUsers();
        this.errorNotifier.success(
          user.is_admin
            ? `${user.nick} is no longer an admin`
            : `${user.nick} is now an admin`,
        );
      },
      error: (e) => this.showError(e),
    });
  }

  openDeleteDialog(user: User): void {
    this.userToDelete = user;
    this.dialog.open(this.deleteDialogTemplate);
  }

  closeDeleteDialog(): void {
    this.dialog.closeAll();
    this.userToDelete = null;
  }

  confirmDeleteUser(): void {
    if (this.userToDelete === null) return;
    this.userService.deleteUser(this.userToDelete.id).subscribe({
      next: () => {
        this.loadUsers();
        this.closeDeleteDialog();
        this.errorNotifier.success('User deleted successfully');
      },
      error: (e) => {
        this.showError(e);
        this.closeDeleteDialog();
      },
    });
  }

  // El back responde {message}: se muestra en el aviso común
  private showError(errorResponse: { error?: { message?: string } }): void {
    this.errorNotifier.show(errorResponse);
  }
}
