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

// Use virtual environment Python to avoid SRE module mismatch
// __dirname is /home/ubuntu/youtube-transcript-app/server when compiled
const projectRoot = path.resolve(__dirname, '..');
const venvPython = path.join(projectRoot, 'venv', 'bin', 'python');
console.log('[Python Path]', venvPython);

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
        
        let command = `"${venvPython}" "${scriptPath}" fetch "${videoId}"`;
        if (languages && languages.length > 0) {
          command += ` "${languages.join(",")}"`;
        }
        
        try {
          const { stdout, stderr } = await execAsync(command, {
            env: {
              ...process.env,
              PYTHONPATH: '',
              PYTHONHOME: ''
            }
          });
          if (stderr) {
            console.error('[Transcript Fetch] stderr:', stderr);
          }
          const result = JSON.parse(stdout.trim());
          return result;
        } catch (error: any) {
          console.error('[Transcript Fetch] Error:', error);
          return {
            success: false,
            error: error.stderr || error.message || "Failed to fetch transcript",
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
        const command = `"${venvPython}" "${scriptPath}" list "${videoId}"`;
        
        try {
          const { stdout, stderr } = await execAsync(command, {
            env: {
              ...process.env,
              PYTHONPATH: '',
              PYTHONHOME: ''
            }
          });
          if (stderr) {
            console.error('[Transcript List] stderr:', stderr);
          }
          const result = JSON.parse(stdout.trim());
          return result;
        } catch (error: any) {
          console.error('[Transcript List] Error:', error);
          return {
            success: false,
            error: error.stderr || error.message || "Failed to list transcripts",
          };
        }
      }),
  }),
});

export type AppRouter = typeof appRouter;
