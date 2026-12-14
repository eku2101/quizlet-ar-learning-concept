import { env } from 'cloudflare:workers';
import { mentorChat } from '../../../../server/mentor.mjs';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) { return mentorChat(request, env); }
