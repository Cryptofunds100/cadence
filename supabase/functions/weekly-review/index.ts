// Supabase Edge Function: weekly-review
// Validates the caller's session, then asks Claude to write the weekly review
// from a prompt the client builds. The Anthropic key stays server-side.
//
// Deploy:  supabase functions deploy weekly-review --project-ref <ref>
// Secret:  supabase secrets set ANTHROPIC_API_KEY=sk-ant-...

import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Mission spec asked for claude-sonnet-4-20250514, but that model isn't
// available on this account; using the current stable Sonnet instead.
const MODEL = "claude-sonnet-4-5-20250929";
const MAX_TOKENS = 1000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return json({ error: "Missing authorization." }, 401);
    }

    // Verify the caller is a real, signed-in user (RLS-scoped client).
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } },
    );
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return json({ error: "Invalid session." }, 401);
    }

    const body = await req.json().catch(() => null);
    const prompt: unknown = body?.prompt;
    if (typeof prompt !== "string" || prompt.length < 10) {
      return json({ error: "Missing prompt." }, 400);
    }

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!apiKey) {
      // No key configured — tell the client to use its local fallback.
      return json({ error: "AI unavailable." }, 503);
    }

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_TOKENS,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!r.ok) {
      const detail = await r.text();
      console.error("Anthropic error", r.status, detail);
      return json({ error: "AI request failed." }, 502);
    }

    const data = await r.json();
    const content: string | undefined = data?.content?.[0]?.text;
    if (!content) {
      return json({ error: "Empty AI response." }, 502);
    }

    return json({ content, source: "ai" }, 200);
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
