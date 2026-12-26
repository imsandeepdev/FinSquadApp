/** The repo is public: the README may name the test agent, never a password. */
const readme: string = jest.requireActual('fs').readFileSync(`${jest.requireActual('path').resolve('README.md')}`, 'utf8');

test('the README has no password in it', () => {
  expect(readme).not.toMatch(/\|\s*Password\s*\|\s*`[^`]+`/i);
  expect(readme).toMatch(/never write a password/);
});
