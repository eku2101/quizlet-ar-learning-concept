// Fail closed unless an owner has verified a promotional grant and its expiry.
// This gate complements Platform billing: paid billing and auto-recharge must
// remain disabled. A project budget alone is not proof of a free balance.
export function freeCreditAccess(env, now = Date.now()) {
  const expiresAt = Date.parse(env.STUDY_BUDDY_FREE_CREDITS_UNTIL || '');
  if (!Number.isFinite(expiresAt)) return {
    ready: false, paused: true, code: 'free_credits_unverified',
    message: 'Live AI is paused until the project owner verifies available free credits. You can still use the study activities and device read-aloud.'
  };
  if (now >= expiresAt) return {
    ready: false, paused: true, code: 'free_credits_expired',
    message: 'This project’s verified free-credit period has ended. Live AI is paused until the owner confirms a new free grant. Study activities and device read-aloud are still available.'
  };
  return {ready: true, paused: false, expiresAt: new Date(expiresAt).toISOString()};
}

export async function providerFailure(response) {
  const data = await response.json().catch(() => null);
  const code = data?.error?.code;
  if (['credit_balance_exhausted', 'insufficient_quota', 'organization_spend_limit_exceeded', 'project_spend_limit_exceeded', 'organization_usage_limit_exceeded'].includes(code)) return {
    status: 429, paused: true, code: 'free_credits_unavailable',
    error: 'Live AI is paused because the project has reached a credit or spending limit. Your question was not answered. You can still use the study activities and device read-aloud. The owner must verify free credits before reconnecting.'
  };
  if (response.status === 429) return {
    status: 429, paused: false, code: 'rate_limited',
    error: 'Buddy is receiving too many requests. Wait a moment before trying again.'
  };
  return {status: 502, paused: false, code: 'ai_unavailable', error: response.status === 401 || response.status === 403
    ? 'The project’s AI connection needs attention. Please check its API access.'
    : 'The AI service could not answer just now. Please try again.'};
}
