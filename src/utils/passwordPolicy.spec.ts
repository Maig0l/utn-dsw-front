import { PASSWORD_PATTERN } from './passwordPolicy';

describe('PASSWORD_PATTERN', () => {
  it.each(['Demo123!', 'abc12345#', 'pass word 1'])(
    'acepta %s',
    (password) => {
      expect(PASSWORD_PATTERN.test(password)).toBe(true);
    },
  );

  // Muy corta, sin números, sin letras o sin carácter especial
  it.each(['Ab1!', 'aaaaaaaa', '12345678', 'Demo1234', '!!!!1111', 'abcdefg!'])(
    'rechaza %s',
    (password) => {
      expect(PASSWORD_PATTERN.test(password)).toBe(false);
    },
  );
});
