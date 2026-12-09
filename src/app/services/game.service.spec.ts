import { TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { GameService } from './game.service';
import { API_URL } from '../../main';

describe('GameService.filterGames', () => {
  let service: GameService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [GameService],
    });
    service = TestBed.inject(GameService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('calls GET /games when no filters are active', () => {
    service.filterGames([], [], [], [], null, null, 0, 5).subscribe();

    const req = httpMock.expectOne(`${API_URL}/games`);
    expect(req.request.method).toBe('GET');
    req.flush({ message: 'ok', data: [] });
  });

  it('omits date query params when startDate and endDate are null', () => {
    service.filterGames([1, 2], [], [], [], null, null, 4, 5).subscribe();

    const req = httpMock.expectOne(
      (r) => r.url === `${API_URL}/games/filter`,
    );
    expect(req.request.params.get('tags')).toBe('1,2');
    expect(req.request.params.get('minStarValue')).toBe('4');
    expect(req.request.params.has('startDate')).toBe(false);
    expect(req.request.params.has('endDate')).toBe(false);
    expect(req.request.params.has('maxStarValue')).toBe(false);
    req.flush({ message: 'ok', data: [] });
  });

  it('sends only startDate when endDate is null', () => {
    const start = new Date('2020-01-01T00:00:00.000Z');
    service.filterGames([], [], [], [], start, null, 0, 5).subscribe();

    const req = httpMock.expectOne(
      (r) => r.url === `${API_URL}/games/filter`,
    );
    expect(req.request.params.get('startDate')).toBe(start.toISOString());
    expect(req.request.params.has('endDate')).toBe(false);
    req.flush({ message: 'ok', data: [] });
  });
});
