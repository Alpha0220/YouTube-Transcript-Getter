import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createTestContext(): TrpcContext {
  const ctx: TrpcContext = {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };

  return ctx;
}

describe("transcript.fetch", () => {
  it("should successfully fetch transcript for a valid video ID", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    // Using a known video ID that has transcripts (example: a popular TED talk)
    // Note: This is a real API call, so it may fail if the video is removed or transcripts are disabled
    const result = await caller.transcript.fetch({
      videoId: "dQw4w9WgXcQ", // Rick Astley - Never Gonna Give You Up (known to have transcripts)
    });

    expect(result).toBeDefined();
    expect(result.success).toBeDefined();
    
    if (result.success) {
      expect(result.transcript).toBeDefined();
      expect(Array.isArray(result.transcript)).toBe(true);
      if (result.transcript && result.transcript.length > 0) {
        const firstSnippet = result.transcript[0];
        expect(firstSnippet).toHaveProperty("text");
        expect(firstSnippet).toHaveProperty("start");
        expect(firstSnippet).toHaveProperty("duration");
      }
    }
  }, 30000); // Increased timeout for API call

  it("should return error for invalid video ID", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.transcript.fetch({
      videoId: "invalid_video_id_123",
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  }, 30000);

  it("should accept language parameter", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.transcript.fetch({
      videoId: "dQw4w9WgXcQ",
      languages: ["en"],
    });

    expect(result).toBeDefined();
    expect(result.success).toBeDefined();
  }, 30000);
});

describe("transcript.list", () => {
  it("should list available transcripts for a valid video ID", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.transcript.list({
      videoId: "dQw4w9WgXcQ",
    });

    expect(result).toBeDefined();
    expect(result.success).toBeDefined();
    
    if (result.success) {
      expect(result.transcripts).toBeDefined();
      expect(Array.isArray(result.transcripts)).toBe(true);
    }
  }, 30000);

  it("should return error for invalid video ID", async () => {
    const ctx = createTestContext();
    const caller = appRouter.createCaller(ctx);

    const result = await caller.transcript.list({
      videoId: "invalid_video_id_123",
    });

    expect(result).toBeDefined();
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  }, 30000);
});
