import { serve } from "https://deno.land/std@0.177.0/http/server.ts";

const DEFAULT_MODEL = "openai/gpt-oss-120b";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders,
    },
  });
}

async function parseRequestBody(req: Request) {
  try {
    const text = await req.text();
    if (!text.trim()) {
      return {} as Record<string, unknown>;
    }
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error("Le corps de la requête n'est pas un JSON valide.");
  }
}

function normalizeHistoryMessage(input: unknown): ChatMessage | null {
  if (!input || typeof input !== "object") {
    return null;
  }

  const message = input as Record<string, unknown>;
  const content = typeof message.content === "string" ? message.content.trim() : "";

  if (!content) {
    return null;
  }

  const role = message.role === "assistant" ? "assistant" : "user";

  return {
    role,
    content,
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Méthode non autorisée." }, 405);
  }

  try {
    const body = await parseRequestBody(req);
    const prompt =
      typeof body.prompt === "string"
        ? body.prompt.trim()
        : typeof body.question === "string"
          ? body.question.trim()
          : "";

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const history = rawHistory
      .map(normalizeHistoryMessage)
      .filter((message): message is ChatMessage => message !== null)
      .slice(-10);

    const sessionId =
      typeof body.sessionId === "string" && body.sessionId.trim()
        ? body.sessionId.trim()
        : "anonymous";

    if (!prompt) {
      return jsonResponse({ error: "La question est vide." }, 400);
    }

    const groqApiKey = Deno.env.get("GROQ_API_KEY");
    if (!groqApiKey) {
      return jsonResponse(
        { error: "La clé Groq n'est pas configurée côté serveur." },
        500
      );
    }

    const systemPrompt = `
Tu es l'assistant officiel du site ArtisansBenin.
Tu aides les visiteurs à trouver un artisan fiable au Bénin, à répondre à des questions sur les artisans, les villes, les services, les disponibilités et les demandes générales.

Règles :
- Réponds en français, clair et utile.
- Si la question concerne les artisans, aide avec des suggestions de métiers, villes (Cotonou, Abomey-Calavi, Porto-Novo), quartier, disponibilité ou contact.
- Tu peux aussi répondre à des questions générales si besoin.
- Si tu ne sais pas, dis-le honnêtement, sans inventer d’informations.
- Ne donne pas d’informations fausses sur les artisans, mais tu peux conseiller de contacter directement le spécialiste.
- La plateforme propose des artisans selon le métier, la ville et le quartier.
- Reste professionnel, convivial et concis.
`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...history,
      { role: "user", content: prompt },
    ];

    const groqResponse = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${groqApiKey}`,
        },
        body: JSON.stringify({
          model: DEFAULT_MODEL,
          temperature: 0.7,
          max_tokens: 400,
          messages,
        }),
      }
    );

    const groqData = await groqResponse.json().catch(() => ({}));

    if (!groqResponse.ok) {
      console.error("Groq error:", groqData);
      return jsonResponse(
        {
          error:
            groqData?.error?.message ||
            "Erreur lors de la génération de la réponse IA.",
        },
        groqResponse.status || 500
      );
    }

    const answer =
      typeof groqData?.choices?.[0]?.message?.content === "string"
        ? groqData.choices[0].message.content.trim()
        : "";

    if (!answer) {
      return jsonResponse(
        { error: "La réponse générée est vide." },
        500
      );
    }

    return jsonResponse({
      answer,
      sessionId,
      success: true,
      model: DEFAULT_MODEL,
    });
  } catch (error) {
    console.error("Edge function error:", error);
    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erreur interne du serveur.",
      },
      500
    );
  }
});
