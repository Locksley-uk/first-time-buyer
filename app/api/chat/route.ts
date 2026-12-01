import Anthropic from "@anthropic-ai/sdk";
import { buildHomesContext, buildPlanContext, buildSystemPrompt } from "@/lib/assistant";
import { parseMortgage, parseSavedHomes, type MortgageSettings, type SavedHome } from "@/lib/homes";
import { DEFAULT_PROFILE, type Profile } from "@/lib/types";
import { NATIONS } from "@/lib/rules";

export const runtime = "nodejs";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGES = 40;
const MAX_CHARS = 4_000;
const SYSTEM_PROMPT = buildSystemPrompt();

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

interface ParsedBody {
  messages: ChatTurn[];
  profile: Profile | null;
  homes: SavedHome[];
  mortgage: MortgageSettings;
}

function parseBody(body: unknown): ParsedBody | string {
  if (!body || typeof body !== "object") return "Invalid request.";
  const { messages, profile, homes, mortgage } = body as Record<string, unknown>;
  if (!Array.isArray(messages) || messages.length === 0) return "No messages.";
  if (messages.length > MAX_MESSAGES) return "This conversation is too long. Start a new chat.";

  const turns: ChatTurn[] = [];
  for (const [i, m] of messages.entries()) {
    const role = (m as ChatTurn)?.role;
    const content = (m as ChatTurn)?.content;
    if (role !== (i % 2 === 0 ? "user" : "assistant")) return "Messages must alternate, starting with the user.";
    if (typeof content !== "string" || !content.trim()) return "Empty message.";
    if (content.length > MAX_CHARS) return `Messages are limited to ${MAX_CHARS} characters.`;
    turns.push({ role, content });
  }
  if (turns[turns.length - 1].role !== "user") return "The last message must be from the user.";

  let parsedProfile: Profile | null = null;
  if (profile && typeof profile === "object") {
    const merged = { ...DEFAULT_PROFILE, ...(profile as Partial<Profile>) };
    const numeric = ["income1", "income2", "savings", "monthlySaving", "targetPrice", "depositPct", "currentRent"] as const;
    const valid =
      NATIONS.some((n) => n.id === merged.nation) &&
      numeric.every((k) => typeof merged[k] === "number" && Number.isFinite(merged[k]) && merged[k] >= 0);
    if (valid) parsedProfile = merged;
  }
  return {
    messages: turns,
    profile: parsedProfile,
    homes: parsedProfile ? parseSavedHomes(homes) : [],
    mortgage: parseMortgage(mortgage),
  };
}

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) {
    return Response.json(
      { error: "The AI helper isn't configured. Set ANTHROPIC_API_KEY on the server." },
      { status: 503 },
    );
  }

  const parsed = parseBody(await req.json().catch(() => null));
  if (typeof parsed === "string") return Response.json({ error: parsed }, { status: 400 });

  const system: Anthropic.Beta.BetaTextBlockParam[] = [
    { type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } },
  ];
  if (parsed.profile) system.push({ type: "text", text: buildPlanContext(parsed.profile) });
  if (parsed.profile && parsed.homes.length) {
    system.push({ type: "text", text: buildHomesContext(parsed.homes, parsed.profile, parsed.mortgage) });
  }

  const stream = getClient().beta.messages.stream({
    model: MODEL,
    max_tokens: 16_000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium" },
    system,
    messages: parsed.messages,
  });

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for await (const event of stream) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(
            encoder.encode(
              "\n\nSorry, I can't help with that one. Try rephrasing, or ask me something else about buying your first home.",
            ),
          );
        } else if (final.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n(Answer cut short. Ask me to continue.)"));
        }
      } catch (err) {
        console.error("chat stream failed", err);
        let msg = "Something went wrong reaching the helper. Please try again.";
        if (err instanceof Anthropic.RateLimitError) msg = "The helper is busy right now. Please try again in a minute.";
        else if (err instanceof Anthropic.AuthenticationError) msg = "The helper isn't configured correctly (authentication failed).";
        else if (err instanceof Anthropic.APIConnectionError) msg = "Couldn't reach the helper. Check your connection and try again.";
        controller.enqueue(encoder.encode(`\n\n[${msg}]`));
      } finally {
        controller.close();
      }
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}
