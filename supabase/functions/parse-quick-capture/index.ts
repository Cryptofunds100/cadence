// Supabase Edge Function: parse-quick-capture
// Turns a spoken check-in transcript into structured check-ins via Claude.
// Returns { checkins: [{ habit_id, completed, reflection? }], mood: number|null }.
//
// Deploy:  supabase functions deploy parse-quick-capture --project-ref <ref>

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MODEL = "claude-sonnet-4-5-20250929";

interface HabitLite {
  id: string;
  name: string;
}
interface ParsedCheckin {
  habit_id: string;
  completed: boolean;
  reflection?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: "Missing authorization." }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) return json({ error: "Invalid session." }, 401);

    const body = await req.json().catch(() => null);
    const transcript: unknown = body?.transcript;
    const habits: HabitLite[] = Array.isArray(body?.habits) ? body.habits : [];
    if (typeof transcript !== "string" || transcript.trim().length < 2) {
      return json({ error: "Empty transcript." }, 400);
    }
    if (habits.length === 0) {
      return json({ checkins: [], mood: null }, 200);
    }

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) return json({ error: "AI unavailable." }, 503);

    const habitList = habits
      .map((h) => `- id:"${h.id}" name:"${h.name}"`)
      .join("\n");

    const prompt = `You parse a spoken daily habit check-in into JSON. The user's habits:
${habitList}

Transcript: "${transcript}"

Return ONLY a JSON object, no prose, no code fences, with this shape:
{"checkins":[{"habit_id":"<one of the ids above>","completed":true,"reflection":"<short optional note, omit if none>"}],"mood":<integer 1-5 or null>}

Rules:
- Only include a habit if the user clearly indicates they did (or didn't) it. Set completed accordingly.
- Map spoken habit references to the closest habit by name; use its exact id.
- mood: infer an energy/mood rating 1-5 if the user mentions how they felt or an energy number, else null.
- reflection: a brief paraphrase of what they said about that habit, if any.`;

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 600,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (!r.ok) {
      console.error("Anthropic error", r.status, await r.text());
      return json({ error: "AI request failed." }, 502);
    }
    const data = await r.json();
    const text: string = data?.content?.[0]?.text ?? "";

    // Extract the JSON object from the response.
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return json({ error: "Could not parse response." }, 502);
    let parsed: { checkins?: ParsedCheckin[]; mood?: number | null };
    try {
      parsed = JSON.parse(match[0]);
    } catch {
      return json({ error: "Could not parse response." }, 502);
    }

    // Validate habit_ids against the provided list; drop anything invented.
    const validIds = new Set(habits.map((h) => h.id));
    const checkins = (parsed.checkins ?? [])
      .filter((c) => validIds.has(c.habit_id))
      .map((c) => ({
        habit_id: c.habit_id,
        completed: c.completed !== false,
        reflection:
          typeof c.reflection === "string" && c.reflection.trim()
            ? c.reflection.trim()
            : undefined,
      }));
    const mood =
      typeof parsed.mood === "number" && parsed.mood >= 1 && parsed.mood <= 5
        ? Math.round(parsed.mood)
        : null;

    return json({ checkins, mood }, 200);
  } catch (e) {
    console.error(e);
    return json({ error: "Unexpected error." }, 500);
  }
});

function json(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
