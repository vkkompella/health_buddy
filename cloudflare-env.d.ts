declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    NEO4J_URI?:string;
    NEO4J_DATABASE?:string;
    NEO4J_USERNAME?:string;
    NEO4J_PASSWORD?:string;
    OPENAI_API_KEY?:string;
    RAZORPAY_KEY_ID?:string;
    RAZORPAY_KEY_SECRET?:string;
    RAZORPAY_PLAN_ID?:string;
    RAZORPAY_WEBHOOK_SECRET?:string;
  }
}
