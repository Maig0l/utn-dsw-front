import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { PlaylistEditComponent } from './playlist-edit.component';
import { PlaylistService } from '../services/playlist.service';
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
