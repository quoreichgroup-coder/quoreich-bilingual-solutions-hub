import { extractSessionCookie } from './jwt.strategy';

describe('extractSessionCookie', () => {
  it('extracts and decodes the session token from the cookie header', () => {
    expect(
      extractSessionCookie({
        headers: {
          cookie: 'theme=dark; quoreich_session=signed%2Dtoken; other=value',
        },
      }),
    ).toBe('signed-token');
  });

  it('returns no token when the session cookie is absent or malformed', () => {
    expect(
      extractSessionCookie({ headers: { cookie: 'theme=dark' } }),
    ).toBeNull();
    expect(
      extractSessionCookie({
        headers: { cookie: 'quoreich_session=%E0%A4%A' },
      }),
    ).toBeNull();
  });
});
