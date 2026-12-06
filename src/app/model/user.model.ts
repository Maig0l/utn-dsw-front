import { Playlist } from './playlist.model';
import { Review } from './review.model.js';
import { Tag } from './tag.model.js';

// Autor de una reseña o playlist, tal como lo responde el back: solo estos campos son públicos
export interface Author {
  id: number;
  nick: string;
  profileImg?: string;
}

export interface User {
  id: number;
  nick: string;
  email: string;
  profile_img?: string;
  is_admin: boolean;
  bio_text?: string;
  linked_accounts: string[];
  playlists: Playlist[];
  likedTags: Tag[];
  reviews: Review[];
}
