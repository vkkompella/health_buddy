declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    NEO4J_URI?:string;
    NEO4J_DATABASE?:string;
    NEO4J_USERNAME?:string;
    NEO4J_PASSWORD?:string;
    OPENAI_API_KEY?:string;
  }
}
