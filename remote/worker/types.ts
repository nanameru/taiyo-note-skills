import type { OAuthHelpers } from '@cloudflare/workers-oauth-provider';
import type { NoteContainer } from './index';
export interface Env {
  OAUTH_PROVIDER: OAuthHelpers;
  NOTE_CONTAINER: DurableObjectNamespace<NoteContainer>;
  OAUTH_KV: KVNamespace;
  NOTE_SESSION_JSON?: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  ALLOWED_GITHUB_LOGINS: string;
}
