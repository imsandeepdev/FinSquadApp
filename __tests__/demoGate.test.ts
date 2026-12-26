/** The demo host answers plain-text 403 until its link is opened once (sets a cookie): open it, then repeat the call. */
import { DEMO_GATE_URL } from '../src/reduxSaga/Config';
import { apiRequest } from '../src/reduxSaga/Request/common/apiRequest';

const reply = (status: number, body: string) => ({ ok: status < 300, status, text: async () => body });

test('a gated call opens the link and is sent again, once', async () => {
  let open = false;
  const urls: string[] = [];
  (globalThis as any).fetch = jest.fn(async (url: string) => {
    urls.push(url);
    if (url === DEMO_GATE_URL) open = true;
    return open ? reply(200, '{"ok":true}') : reply(403, 'Yeh private site hai.');
  });
  await expect(apiRequest({ url: '/mobile/me' })).resolves.toEqual({ ok: true });
  expect(urls).toEqual([expect.stringMatching(/\/mobile\/me$/), DEMO_GATE_URL, expect.stringMatching(/\/mobile\/me$/)]);
});

test("the API's own 403 (JSON) is an error, not the gate", async () => {
  (globalThis as any).fetch = jest.fn(async () => reply(403, '{"error":"Not an agent","code":"AGENTS_ONLY"}'));
  await expect(apiRequest({ url: '/mobile/me' })).rejects.toEqual(expect.objectContaining({ status: 403, code: 'AGENTS_ONLY' }));
  expect(fetch).toHaveBeenCalledTimes(1);
});
