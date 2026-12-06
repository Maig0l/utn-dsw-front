import { Game } from "./game.model.js";
import { Author } from "./user.model";

export interface Playlist {
  id: number;
  name: string;
  description: string;
  isPrivate: boolean;
  author: Author;
  games: Game[];
}
