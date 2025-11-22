import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Youtube, Download, Copy, Check, Languages } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { APP_TITLE } from "@/const";

interface TranscriptSnippet {
  text: string;
  start: number;
  duration: number;
}

interface AvailableTranscript {
  language: string;
  language_code: string;
  is_generated: boolean;
  is_translatable: boolean;
}

export default function Home() {
  const [videoInput, setVideoInput] = useState("");
  const [transcript, setTranscript] = useState<TranscriptSnippet[]>([]);
  const [videoId, setVideoId] = useState("");
  const [copied, setCopied] = useState(false);
  const [availableLanguages, setAvailableLanguages] = useState<AvailableTranscript[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<string>("");
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);

  const listQuery = trpc.transcript.list.useQuery(
    { videoId },
    {
      enabled: !!videoId && showLanguageSelector === false,
    }
  );

  // Handle list query results
  const { data: listData, error: listError, isFetching: isListFetching } = listQuery;
  
  // Effect to handle language list results
  useEffect(() => {
    if (listData && !showLanguageSelector && videoId) {
      if (listData.success && listData.transcripts) {
        setAvailableLanguages(listData.transcripts);
        setShowLanguageSelector(true);
        
        // Auto-select Thai if available, otherwise select first language
        const thaiTranscript = listData.transcripts.find((t: AvailableTranscript) => t.language_code === 'th');
        if (thaiTranscript) {
          setSelectedLanguage('th');
          toast.success("Thai transcript found!");
        } else {
          setSelectedLanguage(listData.transcripts[0]?.language_code || '');
          toast.info(`Thai not available. Found ${listData.transcripts.length} other language(s)`);
        }
      } else {
        toast.error(listData.error || "Failed to list transcripts");
      }
    }
    
    if (listError) {
      toast.error(listError.message || "Failed to list transcripts");
    }
  }, [listData, listError, videoId, showLanguageSelector]);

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

  const handleCheckLanguages = () => {
    const id = extractVideoId(videoInput.trim());
    
    if (!id) {
      toast.error("Invalid YouTube URL or video ID");
      return;
    }

    setVideoId(id);
    setTranscript([]);
    setShowLanguageSelector(false);
  };

  const handleFetchTranscript = () => {
    if (!selectedLanguage) {
      toast.error("Please select a language");
      return;
    }

    fetchMutation.mutate({ 
      videoId, 
      languages: [selectedLanguage] 
    });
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
    a.download = `transcript-${videoId}-${selectedLanguage}.txt`;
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
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="https://www.youtube.com/watch?v=... or video ID"
                  value={videoInput}
                  onChange={(e) => setVideoInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !isListFetching) {
                      handleCheckLanguages();
                    }
                  }}
                  className="flex-1"
                />
                <Button
                  onClick={handleCheckLanguages}
                  disabled={!videoInput.trim() || isListFetching}
                >
                  {isListFetching ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Checking...
                    </>
                  ) : (
                    <>
                      <Languages className="mr-2 h-4 w-4" />
                      Check Languages
                    </>
                  )}
                </Button>
              </div>

              {/* Language Selector */}
              {showLanguageSelector && availableLanguages.length > 0 && (
                <div className="space-y-3 rounded-lg border border-border bg-muted/50 p-4">
                  <div className="flex items-center gap-2">
                    <Languages className="h-5 w-5 text-primary" />
                    <h3 className="font-semibold text-foreground">Select Language</h3>
                    <Badge variant="secondary">{availableLanguages.length} available</Badge>
                  </div>
                  
                  <div className="flex gap-2">
                    <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Choose a language" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableLanguages.map((lang) => (
                          <SelectItem key={lang.language_code} value={lang.language_code}>
                            <div className="flex items-center gap-2">
                              <span>{lang.language}</span>
                              <span className="text-xs text-muted-foreground">({lang.language_code})</span>
                              {lang.language_code === 'th' && (
                                <Badge variant="default" className="ml-2">Thai</Badge>
                              )}
                              {lang.is_generated && (
                                <Badge variant="outline" className="text-xs">Auto</Badge>
                              )}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    
                    <Button
                      onClick={handleFetchTranscript}
                      disabled={!selectedLanguage || fetchMutation.isPending}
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
                </div>
              )}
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
                      <div className="mt-2 flex gap-2">
                        <Badge variant="secondary">
                          {transcript.length} segments
                        </Badge>
                        {selectedLanguage && (
                          <Badge variant="outline">
                            {availableLanguages.find(l => l.language_code === selectedLanguage)?.language || selectedLanguage}
                          </Badge>
                        )}
                      </div>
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
          {transcript.length === 0 && !fetchMutation.isPending && !showLanguageSelector && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Youtube className="h-16 w-16 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  No transcript yet
                </h3>
                <p className="text-muted-foreground max-w-md">
                  Enter a YouTube URL or video ID above and click "Check Languages" to see available transcript options
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="container py-6 text-center text-sm text-muted-foreground">
          <p>Powered by youtube-transcript-api • Supports Thai and multiple languages</p>
        </div>
      </footer>
    </div>
  );
}
