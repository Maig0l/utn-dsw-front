import { Component } from '@angular/core';
import { GameService } from '../../services/game.service';
import { ReviewService } from '../../services/review.service';
import {
  ActivatedRoute,
  Router,
  RouterModule,
  RouterOutlet,
} from '@angular/router';
import { CommonModule } from '@angular/common';
import { ReviewFormComponent } from '../../components/review-form/review-form.component';

import { OnDestroy, OnInit } from '@angular/core';
import { Game } from '../../model/game.model';
import { Review } from '../../model/review.model';
import { Studio } from '../../model/studio.model';

import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';

import { LoginService } from '../../services/auth/login.service';
import { ReviewCardGameComponent } from '../../components/review-card-game/review-card-game.component';
import { linkToStaticResource } from '../../../utils/linkToStaticResource';
import { ErrorNotifierService } from '../../services/error-notifier.service';
import { ConfirmDialogComponent } from '../../components/confirm-dialog/confirm-dialog.component';

@Component({
  selector: 'app-game-details',
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatChipsModule,
    MatTooltipModule,
    RouterModule,
    ReviewFormComponent,
    ReviewCardGameComponent,
  ],
  providers: [RouterOutlet, GameService, ReviewService],
  templateUrl: './game-details.component.html',
  styleUrl: './game-details.component.css',
})
export class GameDetailsComponent implements OnInit, OnDestroy {
  constructor(
    private errorNotifier: ErrorNotifierService,
    private route: ActivatedRoute,
    private gameService: GameService,
    private reviewService: ReviewService,
    private router: Router,
    private loginService: LoginService,
    private dialog: MatDialog,
  ) {}

  sessionType = false; //logged in or not

  currentIndex = 0;
  timeoutId?: number;

  gameId!: number;
  game!: Game;
  review!: Review;
  editing!: boolean;
  devs: Studio[] = [];
  pubs: Studio[] = [];

  reviews: Review[] = [];
  reviewCount = 0;
  score = 0;

  // Para controlar si el usuario actual ya tiene una review
  currentUserHasReview = false;
  currentUserReview: Review | null = null;
  otherUsersReviews: Review[] = [];

  // Para controlar el estado de edición de la review del usuario
  isEditingUserReview = false;

  // Función para manejar recursos estáticos
  protected readonly linkToStaticResource = linkToStaticResource;

  ngOnInit() {
    this.gameId = +this.route.snapshot.paramMap.get('id')!;

    this.loginService.sessionState.subscribe((val) => {
      this.sessionType = val;
      // Verificar reviews cuando cambie el estado de sesión
      if (this.reviews.length > 0) {
        this.checkCurrentUserReview();
      }
    });

    this.fetchGameData();
  }

  ngOnDestroy() {
    window.clearTimeout(this.timeoutId);
  }

  fetchGameData() {
    this.gameService.getOneGame(this.gameId).subscribe((response) => {
      this.game = response;
      // El promedio lo calcula el back (0 si no hay reviews)
      this.score = this.game.averageRating;

      this.devs = this.game.studios.filter(
        (studio) => studio.type === 'Developer' || studio.type === 'Both',
      );

      this.pubs = this.game.studios.filter(
        (studio) => studio.type === 'Publisher' || studio.type === 'Both',
      );

      this.fetchReviews();
    });
  }

  fetchReviews() {
    this.reviewService.getReviewsByGame(this.game.id).subscribe((res) => {
      this.reviews = res.data.sort(
        (a: Review, b: Review) => b.createdAt.getTime() - a.createdAt.getTime(),
      );
      this.reviewCount = res.data.length;

      // Verificar si el usuario actual ya tiene una review
      this.checkCurrentUserReview();
    });
  }

  // Método para refrescar tanto el juego como las reviews
  refreshGameAndReviews() {
    // Refrescar los datos del juego para obtener el rating actualizado
    this.gameService.getOneGame(this.gameId).subscribe((response) => {
      this.game = response;
      this.score = this.game.averageRating;

      // Después refrescar las reviews
      this.fetchReviews();
    });
  }

  // Método para verificar si el usuario actual ya tiene una review
  checkCurrentUserReview() {
    this.currentUserHasReview = false;
    this.currentUserReview = null;
    this.otherUsersReviews = [];

    if (this.loginService.isLoggedIn() && this.reviews.length > 0) {
      const currentUser = this.loginService.currentUserData;

      // Separar la review del usuario actual de las demás
      this.reviews.forEach((review) => {
        if (review.author.id === currentUser.id) {
          this.currentUserReview = review;
          this.currentUserHasReview = true;
        } else {
          this.otherUsersReviews.push(review);
        }
      });
    } else {
      // Si no está logueado, todas las reviews van a otherUsersReviews
      this.otherUsersReviews = [...this.reviews];
    }
  }

  // Confirmación antes de borrar el juego (mismo diálogo que el resto del sistema)
  openModal() {
    ConfirmDialogComponent.open(this.dialog, {
      title: `Delete Game "${this.game?.title ?? ''}"`,
      message:
        'Are you sure you want to delete this game? This action cannot be undone.',
    }).subscribe((confirmed) => {
      if (confirmed) {
        this.deleteGame();
      }
    });
  }

  getGameBanner() {
    return linkToStaticResource(this.game?.banner);
  }

  getGamePortrait() {
    return linkToStaticResource(this.game?.portrait);
  }

  // DELETE GAME ( TODO: maybe inside edit game??)
  deleteGame() {
    this.gameService.deleteGame(this.gameId ?? 0).subscribe({
      next: () => {
        this.errorNotifier.success('Game deleted successfully');
        this.router.navigate(['/homepage']);
      },
      error: (error) => this.errorNotifier.show(error),
    });
  }

  // Check if current user is admin
  isUserAdmin(): boolean {
    if (!this.loginService.isLoggedIn()) {
      return false;
    }
    const userData = this.loginService.currentUserData;
    return userData.is_admin;
  }

  // Verificar si el usuario puede escribir una review (está logueado y no tiene una review ya)
  canWriteReview(): boolean {
    return this.loginService.isLoggedIn() && !this.currentUserHasReview;
  }

  reloadReviews(success: boolean) {
    // Si falló, el formulario ya mostró el motivo
    if (success) {
      this.errorNotifier.success('Review sent successfully');
      this.refreshGameAndReviews();
    }
  }

  // Eliminar la review del usuario actual
  deleteUserReview() {
    if (!this.currentUserReview) return;
    const reviewId = this.currentUserReview.id;

    ConfirmDialogComponent.open(this.dialog, {
      title: 'Delete review',
      message:
        'Are you sure you want to delete your review? This action cannot be undone.',
    }).subscribe((confirmed) => {
      if (!confirmed) return;
      this.reviewService
        .deleteReview(this.loginService.currentUserToken, reviewId)
        .subscribe({
          next: () => {
            this.errorNotifier.success('Review deleted successfully');
            this.refreshGameAndReviews(); // Actualizar tanto el juego como las reviews
          },
          error: (error) => this.errorNotifier.show(error),
        });
    });
  }

  // Iniciar edición de la review del usuario
  startEditingUserReview() {
    this.isEditingUserReview = true;
  }

  // Cancelar edición de la review del usuario
  cancelEditingUserReview() {
    this.isEditingUserReview = false;
  }

  // Manejar cuando se actualiza la review del usuario
  onUserReviewUpdated(success: boolean) {
    if (success) {
      this.isEditingUserReview = false;
      this.refreshGameAndReviews(); // Actualizar tanto el juego como las reviews
      this.errorNotifier.success('Review updated successfully');
    }
    // Si falló, el formulario ya mostró el motivo
  }
}
