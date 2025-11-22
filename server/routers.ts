import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const execAsync = promisify(exec);

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  transcript: router({
    fetch: publicProcedure
      .input(
        z.object({
          videoId: z.string().min(1, "Video ID is required"),
          languages: z.array(z.string()).optional(),
        })
      )
      .mutation(async ({ input }) => {
        const { videoId, languages } = input;
        const scriptPath = path.join(__dirname, "youtube_transcript.py");
        
        let command = `python3 "${scriptPath}" fetch "${videoId}"`;
        if (languages && languages.length > 0) {
          command += ` "${languages.join(",")}"`;
        }
        
        try {
          const { stdout } = await execAsync(command);
          const result = JSON.parse(stdout);
          return result;
        } catch (error: any) {
          return {
            success: false,
            error: error.message || "Failed to fetch transcript",
          };
        }
      }),
    
    list: publicProcedure
      .input(
        z.object({
          videoId: z.string().min(1, "Video ID is required"),
        })
      )
      .query(async ({ input }) => {
        const { videoId } = input;
        const scriptPath = path.join(__dirname, "youtube_transcript.py");
        const command = `python3 "${scriptPath}" list "${videoId}"`;
        
        try {
          const { stdout } = await execAsync(command);
          const result = JSON.parse(stdout);
          return result;
        } catch (error: any) {
          return {
            success: false,
            error: error.message || "Failed to list transcripts",
          };
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
