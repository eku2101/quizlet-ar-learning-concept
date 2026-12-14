import { env } from 'cloudflare:workers';
import { mentorStatus } from '../../../../server/mentor.mjs';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) { return mentorStatus(env, request); }
