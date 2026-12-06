import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { ReviewCardComponent } from './review-card.component';
import { Review } from '../../model/review.model';
import { Game } from '../../model/game.model';

describe('ReviewCardComponent', () => {
  let fixture: ComponentFixture<ReviewCardComponent>;

  // Autor tal como lo responde el back: solo id, nick y profileImg
  const review = {
    id: 1,
    author: { id: 7, nick: 'ana', profileImg: 'ana.png' },
    game: { id: 3, title: 'Some Game' } as Game,
    score: 4,
    createdAt: new Date(),
  } as Review;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReviewCardComponent],
      providers: [provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(ReviewCardComponent);
    fixture.componentRef.setInput('review', review);
    fixture.detectChanges();
  });

  it('shows the profile picture of the author sent by the back', () => {
    const img: HTMLImageElement = fixture.nativeElement.querySelector('.head img');

    expect(img.getAttribute('src')).toContain('/uploads/ana.png');
  });

  it('shows the nick of the author', () => {
    const nick: HTMLElement = fixture.nativeElement.querySelector('#author');

    expect(nick.textContent).toContain('ana');
  });
});
