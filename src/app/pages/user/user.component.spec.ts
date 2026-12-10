import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientModule, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';

import { UserComponent } from './user.component';
import { LoginService } from '../../services/auth/login.service';

describe('UserComponent: delete own account', () => {
  let fixture: ComponentFixture<UserComponent>;
  let http: HttpTestingController;
  let loginService: { logout: jest.Mock };

  function setup(isAdmin: boolean) {
    loginService = {
      isLoggedIn: () => true,
      currentUserData: { id: 2, nick: 'luciano', is_admin: isAdmin },
      logout: jest.fn(),
    } as unknown as { logout: jest.Mock };

    TestBed.configureTestingModule({
      imports: [UserComponent, NoopAnimationsModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { params: of({ nick: 'luciano' }) },
        },
        { provide: LoginService, useValue: loginService },
      ],
    });
    // El import del componente reemplazaría al back falso
    TestBed.overrideComponent(UserComponent, {
      remove: { imports: [HttpClientModule] },
    });
    // El diálogo responde que sí (el usuario confirma)
    TestBed.overrideProvider(MatDialog, {
      useValue: { open: () => ({ afterClosed: () => of(true) }) },
    });

    jest.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(UserComponent);
    fixture.detectChanges();
    http
      .expectOne((r) => r.url.endsWith('/users/by-nick/luciano'))
      .flush({ message: 'ok', data: { id: 2, nick: 'luciano' } });
    fixture.detectChanges();
  }

  const deleteButton = () =>
    fixture.nativeElement.querySelector('.delete-profile-btn');

  it('deletes the account through /users/me and logs out', () => {
    setup(false);

    deleteButton().click();
    http
      .expectOne((r) => r.method === 'DELETE' && r.url.endsWith('/users/me'))
      .flush({ message: 'Account deleted', data: { id: 2, nick: 'luciano' } });

    expect(loginService.logout).toHaveBeenCalled();
  });

  it('deletes one of my playlists after confirming', () => {
    setup(false);
    const component = fixture.componentInstance;
    const playlist = { id: 5, name: 'Favoritos', isPrivate: false };
    component.playlists = [playlist, { id: 6, name: 'Otra' }] as never;
    // PlaylistService.deletePlaylist toma el token de localStorage
    localStorage.setItem('token', 'test-token');

    component.deletePlaylist(playlist as never);
    http
      .expectOne((r) => r.method === 'DELETE' && r.url.endsWith('/playlists/5'))
      .flush({ message: 'Playlist deleted', data: playlist });

    expect(component.playlists.map((p) => p.id)).toEqual([6]);
    localStorage.removeItem('token');
  });

  it('does not offer an admin to delete their own account', () => {
    setup(true);

    expect(deleteButton()).toBeNull();
  });
});
