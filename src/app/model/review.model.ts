import { Author } from './user.model';
import { Game } from './game.model';

export interface Review {
  id: number;
  author: Author;
  game: Game;
  score: number;
  title?: string;
  body?: string;
  createdAt: Date;
}
