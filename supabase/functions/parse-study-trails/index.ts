import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway";
import type {} from "../_shared/ai-gateway/models.d.ts";

const requestSchema = z.object({
  pdf: z.string().min(100),
  filename: z.string().max(255).optional(),
});

const extractionSchema = z.object({
  trails: z.array(z.object({
    name: z.string().min(1),
    tasks: z.array(z.object({
      number: z.number().int().nullable(),
      subject: z.string(),
      topic: z.string().min(1),
      exercise: z.string(),
      progress: z.string(),
    })),
  })).min(1),
});

const extractionJsonSchema = {
  type: "object",
  properties: {
    trails: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          tasks: {
            type: "array",
            items: {
              type: "object",
              properties: {
                number: { type: ["integer", "null"] },
                subject: { type: "string" },
                topic: { type: "string" },
                exercise: { type: "string" },
                progress: { type: "string" },
              },
              required: ["number", "subject", "topic", "exercise", "progress"],
              additionalProperties: false,
            },
          },
        },
        required: ["name", "tasks"],
        additionalProperties: false,
      },
    },
  },
  required: ["trails"],
  additionalProperties: false,
} as const;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido" }, 405);

  try {
    const authorization = req.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ")) return json({ error: "Sessão expirada. Entre novamente." }, 401);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !supabaseAnonKey) return json({ error: "Autenticação indisponível." }, 500);

    const authClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authorization } },
    });
    const { data: authData, error: authError } = await authClient.auth.getUser();
    if (authError || !authData.user) return json({ error: "Sessão expirada. Entre novamente." }, 401);

    const body = requestSchema.safeParse(await req.json());
    if (!body.success) return json({ error: "Envie um PDF válido.", details: body.error.flatten() }, 400);

    const fileData = body.data.pdf.startsWith("data:")
      ? body.data.pdf
      : `data:application/pdf;base64,${body.data.pdf}`;
    const filename = body.data.filename || "trilhas.pdf";

    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      input: [{
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Extraia a tabela principal de trilhas de estudo deste PDF para JSON, sem resumir e sem inventar conteúdo.

Regras:
- Use somente as linhas da tabela principal com as colunas Trilha, #, Disciplina, Tema da aula, Exerc. e Progresso.
- Ignore menus, cartões laterais, ranking, percentuais de resumo, cabeçalhos, rodapés, URLs e botões.
- Cada linha numerada da tabela principal é uma tarefa. Preserve a ordem original e os textos, incluindo capítulos e subcapítulos.
- O campo name deve ser exatamente o nome da trilha da coluna Trilha, como "Trilha 01". Quando a célula Trilha estiver vazia, a tarefa pertence à última trilha explícita da tabela principal, mesmo entre páginas.
- Não confunda os nomes de trilhas dos cartões laterais com a coluna Trilha da tabela principal.
- Una continuações da mesma tarefa que tenham sido quebradas entre páginas; não crie uma tarefa sem número para uma continuação.
- number é o número da coluna #, subject é a Disciplina, topic é o Tema da aula, exercise é a coluna Exerc. e progress é a coluna Progresso.
- Use string vazia para exercise ou progress quando estiverem vazios. Não use o progresso do documento para concluir tarefas.
- Não corrija ortografia, não traduza e não acrescente tarefas que não estejam no documento.
- Retorne todas as trilhas e todas as tarefas encontradas, na ordem do documento.`,
          },
          { type: "input_file", filename, file_data: fileData },
        ],
      }],
      text: {
        format: {
          type: "json_schema",
          name: "study_trails_extraction",
          schema: extractionJsonSchema,
          strict: true,
        },
      },
      max_output_tokens: 60000,
    });

    let output = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") output += event.delta;
      if (event.type === "response.completed") completed = true;
      if (event.type === "response.failed" || event.type === "response.incomplete") {
        throw new Error("A leitura do PDF não foi concluída.");
      }
    }
    if (!completed || !output.trim()) throw new Error("A leitura do PDF não retornou um resultado completo.");

    const extracted = extractionSchema.parse(JSON.parse(output));
    return json({ trails: extracted.trails });
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("parse-study-trails gateway error", error.code, error.httpStatus, error.ids);
      if (error.code === "rate_limited") return json({ error: "Limite de uso da IA atingido. Tente mais tarde." }, 429);
      if (error.code === "payment_required") return json({ error: "Créditos de IA esgotados." }, 402);
      if (error.code === "request_rejected") return json({ error: "Não consegui ler este PDF. Verifique se a tabela de trilhas está legível." }, 400);
      return json({ error: "Falha ao interpretar o PDF. Tente novamente." }, 500);
    }
    console.error("parse-study-trails error", error);
    return json({ error: "Não consegui organizar as trilhas deste PDF." }, 500);
  }
});
