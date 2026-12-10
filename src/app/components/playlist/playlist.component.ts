import { Component, OnInit } from '@angular/core';
import { PlaylistService } from '../../services/playlist.service';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { CommonModule } from '@angular/common';
import { Router, RouterOutlet } from '@angular/router';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { Playlist } from '../../model/playlist.model';
import { Game } from '../../model/game.model';
import { User } from '../../model/user.model';
import { UserService } from '../../services/user.service';
import { LoginService } from '../../services/auth/login.service';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { debounceTime, map, Observable, of, switchMap } from 'rxjs';
import { GameService } from '../../services/game.service';
import { MatChipsModule } from '@angular/material/chips';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ErrorNotifierService } from '../../services/error-notifier.service';
import { linkToStaticResource } from '../../../utils/linkToStaticResource';

@Component({
  selector: 'app-playlist',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CommonModule,
    MatIconModule,
    MatFormFieldModule,
    MatButtonModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatAutocompleteModule,
    MatChipsModule,
  ],
  providers: [
    RouterOutlet,
    PlaylistService,
    FormBuilder,
    UserService,
    GameService,
    LoginService,
  ],
  templateUrl: './playlist.component.html',
  // Usa los mismos estilos que la edición de playlists, para que las dos pantallas se vean iguales
  styleUrl: '../playlist-edit/playlist-edit.component.css',
})
export class PlaylistComponent implements OnInit {
  constructor(
    private errorNotifier: ErrorNotifierService,
    private playlistService: PlaylistService,
    private gameService: GameService,
    private router: Router,
    private userService: UserService,
    private loginService: LoginService,
    private snackBar: MatSnackBar,
  ) {}

  // Autocomplete
  myControl = new FormControl('');
  options: Game[] = []; //stores all games from the search
  filteredOptions!: Observable<Game[]>;

  playlist!: Playlist;
  user!: User;

  private _filter(value: string): Observable<Game[]> {
    const filterValue = value.toLowerCase();
    // Con el buscador vacío no se muestran opciones (si no, queda la lista anterior con juegos ya elegidos)
    if (filterValue === '') {
      return of([]);
    }
    return this.gameService.findGamesByTitle(filterValue).pipe(
      map((data: Game[]) => {
        this.options = data;
        // Filtrar juegos que ya están seleccionados
        const selectedGameIds = this.gameSelected.map((game) => game.id);
        return this.options.filter(
          (option) =>
            option.title.toLowerCase().includes(filterValue) &&
            !selectedGameIds.includes(option.id),
        );
      }),
    );
  }

  gameSelected: Game[] = [];
  addGame(game: Game) {
    if (this.gameSelected.some((selected) => selected.id === game.id)) {
      // Mismo aviso que en la edición de playlists
      this.snackBar.open(
        `"${game.title}" is already in the playlist`,
        'Close',
        {
          duration: 2000,
          horizontalPosition: 'center',
          verticalPosition: 'top',
        },
      );
      return;
    }
    this.gameSelected.push(game);
  }
  remove(game: Game): void {
    this.gameSelected.splice(this.gameSelected.indexOf(game), 1);
  }

  userPlaylists: Playlist[] = [];

  ngOnInit(): void {
    this.filteredOptions = this.myControl.valueChanges.pipe(
      debounceTime(300),
      switchMap((value) => this._filter(value || '')),
    );
    this.getUser();

    // Inicializar el formulario con el ID del usuario logueado
    if (this.loginService.isLoggedIn()) {
      this.playlistForm.patchValue({
        owner: this.loginService.currentUserData.id,
      });
    }
  }
  //este es el que uso para crear
  playlistForm = new FormGroup({
    name: new FormControl(''),
    description: new FormControl(''),
    isPrivate: new FormControl(false),
    owner: new FormControl<number | null>(null), // Se establecerá dinámicamente en ngOnInit
  });

  playlistCreated = false;
  addPlaylist() {
    this.playlistCreated = false;
    this.playlistService
      .addPlaylist(
        this.playlistForm.value.name ?? '',
        this.playlistForm.value.description ?? '',
        this.playlistForm.value.isPrivate ?? false,
        this.user.id, // TODO cambiar por los datos del user bien puestos
        this.gameSelected.map((game) => game.id),
      )
      .subscribe({
        next: (responsePlaylist) => {
          this.playlist = responsePlaylist;
          this.playlistCreated = true;
          // Mismo aviso que al editar una playlist
          this.snackBar.open('Playlist created successfully', 'Close', {
            duration: 3000,
            horizontalPosition: 'center',
            verticalPosition: 'top',
          });
        },
        error: (error) => this.errorNotifier.show(error),
      });
  }
  goToUserProfile() {
    this.router.navigate(['/user', this.user.nick]);
  }
  goToHomepage() {
    this.router.navigate(['/']);
  }
  addNewPlaylist() {
    this.playlistCreated = false;
    this.playlistForm.reset();
    this.gameSelected = [];
  }

  getUser() {
    if (this.loginService.isLoggedIn()) {
      this.user = this.loginService.currentUserData;
    } else {
      // Redirigir al login si no está logueado
      this.router.navigate(['/login']);
    }
  }

  protected readonly linkToStaticResource = linkToStaticResource;
}
