import { env } from 'cloudflare:workers';
import { transcribeQuestion } from '../../../../server/transcribe.mjs';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) { return transcribeQuestion(request, env); }
