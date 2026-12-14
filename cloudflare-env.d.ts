declare namespace Cloudflare {
  interface Env {
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
    OPENAI_TRANSCRIBE_MODEL?: string;
    STUDY_BUDDY_FREE_CREDITS_UNTIL?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
