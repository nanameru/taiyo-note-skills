import { WorkerEntrypoint } from 'cloudflare:workers';
import { Container } from '@cloudflare/containers';
import { OAuthProvider } from '@cloudflare/workers-oauth-provider';
import { authHandler } from './oauth';
import { isAuthorized } from './access';
import type { Env } from './types';
export class NoteContainer extends Container<Env> {
  defaultPort = 8080;
  sleepAfter = '10m';
  enableInternet = true;
  constructor(ctx: DurableObjectState<{}>, env: Env) {
    super(ctx, env);
    this.envVars = { NOTE_SESSION_JSON: env.NOTE_SESSION_JSON ?? '', USE_FILE_SESSION: '1', NOTE_MCP_DATA_DIR: '/tmp/note-session' };
  }
}
class NoteApi extends WorkerEntrypoint<Env> {
  async fetch(request: Request): Promise<Response> {
    const login = (this.ctx.props as {login?: unknown}).login;
    if (!isAuthorized(login, this.env.ALLOWED_GITHUB_LOGINS)) return new Response('Forbidden', {status:403});
    const url = new URL(request.url);
    if (url.pathname !== '/mcp' && url.pathname !== '/mcp/') return new Response('Not found', {status:404});
    const headers = new Headers(request.headers);
    headers.delete('Authorization');
    headers.delete('Cookie');
    headers.delete('Host');
    return this.env.NOTE_CONTAINER.getByName('primary').fetch(new Request('http://container/mcp', {
      method: request.method, headers, body: ['GET','HEAD'].includes(request.method) ? undefined : request.body,
    }));
  }
}
export default new OAuthProvider({
  authorizeEndpoint:'/authorize', tokenEndpoint:'/oauth/token', clientRegistrationEndpoint:'/oauth/register',
  apiRoute:'/mcp', apiHandler:NoteApi, defaultHandler:authHandler,
});
