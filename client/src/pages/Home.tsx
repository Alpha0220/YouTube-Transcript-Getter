import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Youtube, Download, Copy, Check } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { APP_TITLE } from "@/const";

interface TranscriptSnippet {
  text: string;
  start: number;
  duration: number;
}

export default function Home() {
  const [videoInput, setVideoInput] = useState("");
  const [transcript, setTranscript] = useState<TranscriptSnippet[]>([]);
  const [videoId, setVideoId] = useState("");
  const [copied, setCopied] = useState(false);

  const fetchMutation = trpc.transcript.fetch.useMutation({
    onSuccess: (data) => {
      if (data.success && data.transcript) {
        setTranscript(data.transcript);
        toast.success("Transcript fetched successfully!");
      } else {
        toast.error(data.error || "Failed to fetch transcript");
        setTranscript([]);
      }
    },
    onError: (error) => {
      toast.error(error.message || "An error occurred");
      setTranscript([]);
    },
  });

  const extractVideoId = (input: string): string | null => {
    // Handle various YouTube URL formats
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/, // Direct video ID
    ];

    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match && match[1]) {
        return match[1];
      }
    }

    return null;
  };

  const handleFetch = () => {
    const id = extractVideoId(videoInput.trim());
    
    if (!id) {
      toast.error("Invalid YouTube URL or video ID");
      return;
    }

    setVideoId(id);
    fetchMutation.mutate({ videoId: id });
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const handleDownload = () => {
    if (transcript.length === 0) return;

    const content = transcript
      .map((item) => `[${formatTime(item.start)}] ${item.text}`)
      .join("\n\n");

    const blob = new Blob([content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `transcript-${videoId}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Transcript downloaded!");
  };

  const handleCopy = () => {
    if (transcript.length === 0) return;

    const content = transcript
      .map((item) => `[${formatTime(item.start)}] ${item.text}`)
      .join("\n\n");

    navigator.clipboard.writeText(content);
    setCopied(true);
    toast.success("Transcript copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container py-6">
          <div className="flex items-center gap-3">
            <Youtube className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-bold text-foreground">{APP_TITLE}</h1>
          </div>
          <p className="mt-2 text-muted-foreground">
            Extract transcripts and subtitles from any YouTube video instantly
          </p>
        </div>
      </header>

      {/* Main Content */}
      <main className="container py-12">
        <div className="mx-auto max-w-4xl space-y-8">
          {/* Input Section */}
          <Card>
            <CardHeader>
              <CardTitle>Get YouTube Transcript</CardTitle>
              <CardDescription>
                Enter a YouTube URL or video ID to fetch the transcript
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  placeholder="https://www.youtube.com/watch?v=... or video ID"
                  value={videoInput}
                  onChange={(e) => setVideoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !fetchMutation.isPending) {
                      handleFetch();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  onClick={handleFetch}
                  disabled={!videoInput.trim() || fetchMutation.isPending}
                >
                  {fetchMutation.isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Fetching...
                    </>
                  ) : (
                    "Fetch Transcript"
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Results Section */}
          {transcript.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Transcript</CardTitle>
                    <CardDescription>
                      <Badge variant="secondary" className="mt-2">
                        {transcript.length} segments
                      </Badge>
                    </CardDescription>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleCopy}>
                      {copied ? (
                        <>
                          <Check className="mr-2 h-4 w-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="mr-2 h-4 w-4" />
                          Copy
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleDownload}>
                      <Download className="mr-2 h-4 w-4" />
                      Download
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-4">
                  {transcript.map((item, index) => (
                    <div
                      key={index}
                      className="flex gap-4 rounded-lg border border-border bg-card p-4 hover:bg-accent/50 transition-colors"
                    >
                      <div className="flex-shrink-0">
                        <Badge variant="outline" className="font-mono">
                          {formatTime(item.start)}
                        </Badge>
                      </div>
                      <p className="text-foreground leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty State */}
          {transcript.length === 0 && !fetchMutation.isPending && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Youtube className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No transcript yet
                </h3>
                <p className="text-muted-foreground max-w-md">
                  Enter a YouTube URL or video ID above to fetch and view the transcript
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="container py-6 text-center text-sm text-muted-foreground">
          <p>Powered by youtube-transcript-api</p>
        </div>
      </footer>
    </div>
  );
}
