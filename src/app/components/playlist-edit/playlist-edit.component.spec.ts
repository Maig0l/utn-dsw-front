import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { PlaylistEditComponent } from './playlist-edit.component';
import { PlaylistService } from '../../services/playlist.service';
import { GameService } from '../../services/game.service';
import { UserService } from '../../services/user.service';
import { LoginService } from '../../services/auth/login.service';
import { Playlist } from '../../model/playlist.model';

describe('PlaylistEditComponent', () => {
  let fixture: ComponentFixture<PlaylistEditComponent>;
  let component: PlaylistEditComponent;
  let router: { navigate: jest.Mock };
  let snackBar: { open: jest.Mock };

  // Playlist tal como la responde el back: el dueño viene en author, no en owner
  const playlist = {
    id: 5,
    name: 'Favoritos',
    description: 'Mis juegos',
    isPrivate: false,
    author: { id: 2, nick: 'luciano' },
    games: [],
  } as Playlist;

  function setup(loggedUserId: number) {
    router = { navigate: jest.fn() };
    snackBar = { open: jest.fn() };

    TestBed.configureTestingModule({
      imports: [PlaylistEditComponent, NoopAnimationsModule],
      providers: [
        { provide: Router, useValue: router },
        { provide: MatSnackBar, useValue: snackBar },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => '5' } } },
        },
        {
          provide: PlaylistService,
          useValue: { getOnePlaylist: jest.fn().mockReturnValue(of(playlist)) },
        },
        { provide: GameService, useValue: {} },
        { provide: UserService, useValue: {} },
        {
          provide: LoginService,
          useValue: {
            isLoggedIn: () => true,
            currentUserData: { id: loggedUserId, nick: 'someone' },
          },
        },
      ],
    });

    fixture = TestBed.createComponent(PlaylistEditComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('lets the author of the playlist edit it', () => {
    setup(2);

    expect(snackBar.open).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(component.playlistForm.value.name).toBe('Favoritos');
    expect(component.playlistForm.value.owner).toBe(2);
  });

  // Con el service real (sin mock) y el back falso: comprueba lo que de verdad llega al componente
  describe('with the real PlaylistService', () => {
    let http: HttpTestingController;

    beforeEach(() => {
      // El service real arma el header con el token de la sesión
      localStorage.setItem('token', 'fake-token');
      router = { navigate: jest.fn() };
      snackBar = { open: jest.fn() };

      TestBed.configureTestingModule({
        imports: [PlaylistEditComponent, NoopAnimationsModule],
        providers: [
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: Router, useValue: router },
          { provide: MatSnackBar, useValue: snackBar },
          {
            provide: ActivatedRoute,
            useValue: { snapshot: { paramMap: { get: () => '5' } } },
          },
          { provide: GameService, useValue: {} },
          { provide: UserService, useValue: {} },
          {
            provide: LoginService,
            useValue: {
              isLoggedIn: () => true,
              currentUserData: { id: 2, nick: 'luciano' },
            },
          },
        ],
      });

      http = TestBed.inject(HttpTestingController);
      fixture = TestBed.createComponent(PlaylistEditComponent);
      component = fixture.componentInstance;
      fixture.detectChanges();
      // El back responde {message, data}: el service tiene que entregar solo data
      http
        .expectOne((r) => r.method === 'GET' && r.url.endsWith('/playlists/5'))
        .flush({ message: 'ok', data: playlist });
    });

    afterEach(() => localStorage.removeItem('token'));

    it('keeps the playlist (not the response wrapper) after saving', () => {
      component.updatePlaylist();
      http
        .expectOne((r) => r.method === 'PUT' && r.url.endsWith('/playlists/5'))
        .flush({ message: 'updated', data: playlist });

      expect(component.playlistUpdated).toBe(true);
      expect(component.playlist.id).toBe(5);

      component.goToPlaylist();
      expect(router.navigate).toHaveBeenCalledWith(['/playlist', 5]);
    });
  });

  it('sends another user away from the playlist', () => {
    setup(99);

    expect(snackBar.open).toHaveBeenCalledWith(
      'You do not have permission to edit this playlist',
      'Close',
      expect.anything(),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/user', 'someone']);
  });
});
