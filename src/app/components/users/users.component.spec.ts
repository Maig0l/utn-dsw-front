import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { of, throwError } from 'rxjs';

import { UsersComponent } from './users.component';
import { User } from '../../model/user.model';
import { LoginService } from '../../services/auth/login.service';
import { UserService } from '../../services/user.service';
import { ErrorNotifierService } from '../../services/error-notifier.service';

function makeUser(id: number, nick: string, is_admin: boolean): User {
  return {
    id,
    nick,
    email: `${nick}@example.com`,
    is_admin,
    linked_accounts: [],
    playlists: [],
    likedTags: [],
    reviews: [],
  };
}

describe('UsersComponent', () => {
  let component: UsersComponent;
  let fixture: ComponentFixture<UsersComponent>;
  let userService: {
    getAllUsers: jest.Mock;
    changeRole: jest.Mock;
    deleteUser: jest.Mock;
  };
  // Los avisos se simulan: el snackbar real necesita animaciones que jsdom no tiene
  let notifier: { show: jest.Mock; error: jest.Mock; success: jest.Mock };

  const admin = makeUser(1, 'admin', true);
  const luciano = makeUser(2, 'luciano', false);

  beforeEach(async () => {
    notifier = { show: jest.fn(), error: jest.fn(), success: jest.fn() };
    userService = {
      getAllUsers: jest.fn().mockReturnValue(of([admin, luciano])),
      changeRole: jest.fn().mockReturnValue(of(luciano)),
      deleteUser: jest.fn().mockReturnValue(of(luciano)),
    };

    await TestBed.configureTestingModule({
      imports: [UsersComponent, BrowserAnimationsModule],
      providers: [
        { provide: UserService, useValue: userService },
        { provide: ErrorNotifierService, useValue: notifier },
        // El admin logueado es el usuario 1
        { provide: LoginService, useValue: { currentUserData: admin } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(UsersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('lists the users on init', () => {
    expect(component.users.length).toBe(2);
    expect(component.paginatedUsers.length).toBe(2);
  });

  it('filters by nick or email', () => {
    component.searchTerm = 'LUCI';
    component.filterUsers();

    expect(component.filteredUsers).toEqual([luciano]);
  });

  it('does not allow acting on the logged in admin', () => {
    expect(component.isSelf(admin)).toBe(true);
    expect(component.isSelf(luciano)).toBe(false);
  });

  it('makes a USER admin and reloads the list', () => {
    component.toggleAdmin(luciano);

    expect(userService.changeRole).toHaveBeenCalledWith(2, true);
    expect(userService.getAllUsers).toHaveBeenCalledTimes(2);
  });

  it('removes the admin role from an ADMIN', () => {
    component.toggleAdmin(makeUser(3, 'miguel', true));

    expect(userService.changeRole).toHaveBeenCalledWith(3, false);
  });

  it('deletes the chosen user and reloads the list', () => {
    component.userToDelete = luciano;
    component.confirmDeleteUser();

    expect(userService.deleteUser).toHaveBeenCalledWith(2);
    expect(userService.getAllUsers).toHaveBeenCalledTimes(2);
  });

  it('shows the message of the backend when something fails', () => {
    userService.changeRole.mockReturnValue(
      throwError(() => ({ error: { message: 'You cannot change your own role' } })),
    );

    component.toggleAdmin(luciano);

    expect(notifier.show).toHaveBeenCalledWith({
      error: { message: 'You cannot change your own role' },
    });
  });
});
