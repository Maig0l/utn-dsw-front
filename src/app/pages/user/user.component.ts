import { Component, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormGroup } from '@angular/forms';
import { ActivatedRoute, Params, Router, RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { UserService } from '../../services/user.service';
import { TagService } from '../../services/tag.service';
import { PlaylistService } from '../../services/playlist.service';
import { Playlist } from '../../model/playlist.model';
import { Tag } from '../../model/tag.model';
import { User } from '../../model/user.model';
import { Review } from '../../model/review.model';
//import { Game } from '../../model/game.model';
import { HttpClientModule } from '@angular/common/http';
import { GameService } from '../../services/game.service';

import { MatCardModule } from '@angular/material/card';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatRippleModule } from '@angular/material/core';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { environment } from '../../../environments/environment';
import { LoginService } from '../../services/auth/login.service';
import { ReviewService } from '../../services/review.service';
import { ReviewCardComponent } from '../../components/review-card/review-card.component';
import { linkToStaticResource } from '../../../utils/linkToStaticResource';
import { ErrorNotifierService } from '../../services/error-notifier.service';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CommonModule,
    HttpClientModule,
    MatCardModule,
    MatIconModule,
    MatFormFieldModule,
    MatButtonModule,
    MatInputModule,
    MatSelectModule,
    MatRippleModule,
    MatChipsModule,
    MatTooltipModule,
    ReviewCardComponent,
    RouterModule,
    MatDialogModule,
  ],
  providers: [UserService, TagService, PlaylistService],
  templateUrl: './user.component.html',
  styleUrl: './user.component.css',
})
export class UserComponent implements OnInit {
  goToPlaylist(id: number) {
    this.router.navigate(['/playlist', id]);
  }

  goToGame(gameId: number) {
    this.router.navigate(['/game', gameId]);
  }

  // TODO: Delete
  userForm = new FormGroup({
    nick: new FormGroup(''),
    email: new FormGroup(''),
    profile_img: new FormGroup(''),
    bio_text: new FormGroup(''),
    linked_accounts: new FormGroup(''),
  });

  playlists!: Playlist[];
  likedTags!: Tag[];
  reviews!: Review[];

  user: User | undefined;
  canEditProfile = false;
  canDeleteAccount = false;

  // Computed property para playlists visibles
  get visiblePlaylists(): Playlist[] {
    if (!this.playlists) return [];

    // Si el usuario puede editar el perfil (es su propio perfil), mostrar todas las playlists
    if (this.canEditProfile) {
      return this.playlists;
    }

    // Si es otro usuario, solo mostrar playlists públicas
    return this.playlists.filter((playlist) => !playlist.isPrivate);
  }

  apiUrl = environment.apiUrl;

  constructor(
    private userService: UserService,
    private gameService: GameService,
    private reviewService: ReviewService,
    private router: Router,
    private tagService: TagService,
    private playlistService: PlaylistService,
    private activatedRoute: ActivatedRoute,
    private loginService: LoginService,
    private dialog: MatDialog,
    private errorNotifier: ErrorNotifierService,
  ) {}

  ngOnInit() {
    //let userDisplayedId: number;
    let userDisplayedNick: string;

    this.activatedRoute.params.subscribe({
      next: (params: Params) => {
        if (!params['nick']) {
          this.router.navigate(['/homepage']);
          return;
        }

        userDisplayedNick = params['nick'];

        this.userService
          .getUserByNick(userDisplayedNick)
          .subscribe((responseUser) => {
            this.user = responseUser;
            if (!this.user) {
              this.router.navigate(['/homepage']);
              return;
            }

            // Verificar si el usuario logueado puede editar este perfil
            this.checkEditPermission(userDisplayedNick);

            this.likedTags = this.user.likedTags;
            this.getReviews();
            this.getUserPlaylists(this.user.id);
          });
      },
    });
  }

  //showProfile(id: number) {}

  getReviews(): void {
    if (!this.user) throw Error("User didn't load in time");

    this.reviewService.getReviewsByAuthor(this.user).subscribe((value) => {
      this.reviews = value;
    });
  }

  getUserPlaylists(id: number) {
    this.playlistService.getPlaylistsByOwner(id).subscribe((response) => {
      this.playlists = response;
    });
  }

  goToEditProfile() {
    if (this.user) {
      this.router.navigate([`user/${this.user.id}/edit`]);
    }
  }

  deleteUser() {
    if (!this.user) {
      this.errorNotifier.error('User not found');
      return;
    }

    // Verificación adicional de seguridad: solo el propio usuario puede eliminar su cuenta
    if (!this.loginService.isLoggedIn()) {
      this.errorNotifier.error('Must be logged in to delete account');
      return;
    }

    const currentUser = this.loginService.currentUserData;
    if (currentUser.id !== this.user.id) {
      this.errorNotifier.error('You can only delete your own account');
      return;
    }

    // Mismo diálogo de confirmación que el resto del sistema
    ConfirmDialogComponent.open(this.dialog, {
      title: 'Delete your account',
      message:
        'This will permanently delete your account, your reviews and your playlists. This action cannot be undone.',
      confirmText: 'Delete my account',
    }).subscribe((confirmed) => {
      if (confirmed && this.user) {
        this.userService.deleteOwnAccount().subscribe({
          next: () => {
            this.errorNotifier.success('User deleted successfully');
            // Cerrar sesión y redirigir al home
            this.loginService.logout();
            this.router.navigate(['/']);
          },
          error: (error) => {
            console.error('Error deleting user:', error);
            let errorMessage = 'Error deleting user';

            // Mostrar mensajes más específicos según el tipo de error
            if (error.status === 401) {
              errorMessage = 'Authentication error. Please log in again.';
            } else if (error.status === 403) {
              errorMessage =
                'You do not have permission to delete this account.';
            }

            this.errorNotifier.error(errorMessage);
          },
        });
      }
    });
  }

  expandedReviewId: number | null = null;

  closeReviewModal() {
    this.expandedReviewId = null;
  }

  handleExpandedChange(expanded: boolean) {
    if (!expanded) {
      this.expandedReviewId = null;
    }
  }
  // Add this method to your UserComponent class

  toggleReviewExpand(reviewId: number): void {
    if (this.expandedReviewId === reviewId) {
      this.expandedReviewId = null;
    } else {
      this.expandedReviewId = reviewId;
    }
  }

  expandedPlaylistId: number | null = null;

  togglePlaylistExpand(playlistId: number): void {
    if (this.expandedPlaylistId === playlistId) {
      this.expandedPlaylistId = null;
    } else {
      this.expandedPlaylistId = playlistId;
    }
  }

  goToEditPlaylist(playlistId: number): void {
    // Verificar que el usuario puede editar (es el propietario)
    if (!this.canEditProfile) {
      this.errorNotifier.error(
        'You do not have permission to edit this playlist',
      );
      return;
    }

    // Navegar al componente de edición de playlist
    this.router.navigate(['/playlist', playlistId]);
  }

  // Solo el dueño puede borrar sus playlists (el back también lo controla)
  deletePlaylist(playlist: Playlist): void {
    if (!this.canEditProfile) return;
    ConfirmDialogComponent.open(this.dialog, {
      title: `Delete Playlist "${playlist.name}"`,
      message:
        'Are you sure you want to delete this playlist? This action cannot be undone.',
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.playlistService.deletePlaylist(playlist.id).subscribe({
        next: () => {
          this.expandedPlaylistId = null;
          this.playlists = this.playlists.filter((p) => p.id !== playlist.id);
          this.errorNotifier.success('Playlist deleted successfully');
        },
        error: (error) => this.errorNotifier.show(error),
      });
    });
  }

  private checkEditPermission(profileNick: string): void {
    // Verificar si el usuario está logueado y si coincide con el perfil mostrado
    this.canEditProfile =
      this.loginService.isLoggedIn() &&
      this.loginService.currentUserData.nick === profileNick;
    // Un admin no puede borrar su propia cuenta (el back también lo impide)
    this.canDeleteAccount =
      this.canEditProfile && !this.loginService.currentUserData.is_admin;
  }

  protected readonly linkToStaticResource = linkToStaticResource;
}
