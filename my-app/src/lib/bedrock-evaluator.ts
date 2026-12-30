import {
  BedrockRuntimeClient,
  ConverseCommand,
} from "@aws-sdk/client-bedrock-runtime";

export type CoreEvaluationResult = {
  llmScore: number; // 0..10 scale
  pointsAwarded: number; // 0..maxPoints
  matchedKeywords: string[];
  missingKeywords: string[];
  feedback: string;
  evaluationSource: "BEDROCK" | "FALLBACK_KEYWORD";
};

function hasBedrockCredentials(): boolean {
  const accessKey = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();
  const modelId = process.env.BEDROCK_MODEL_ID?.trim();
  return Boolean(accessKey && secretKey && modelId);
}

/**
 * Deterministic fallback evaluator matching the Excel rubric when AWS Bedrock
 * credentials are still placeholders.
 */
function evaluateWithKeywordFallback(params: {
  answer: string;
  keywords: string[];
  maxPoints: number;
}): CoreEvaluationResult {
  const normalized = params.answer.toLowerCase();
  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of params.keywords) {
    const clean = kw.toLowerCase().trim();
    // Match full phrase or significant tokens from multi-word keywords
    const tokens = clean.split(/\s+/).filter((t) => t.length >= 3);
    const matched =
      normalized.includes(clean) ||
      (tokens.length > 0 && tokens.every((t) => normalized.includes(t)));

    if (matched) {
      matchedKeywords.push(kw);
    } else {
      missingKeywords.push(kw);
    }
  }

  const count = matchedKeywords.length;
  const wordCount = params.answer.trim().split(/\s+/).filter(Boolean).length;

  let llmScore = 0;
  if (wordCount < 6) {
    llmScore = 1.5;
  } else if (count >= 6) {
    llmScore = 9.5;
  } else if (count >= 4) {
    llmScore = 7.8;
  } else if (count >= 2) {
    llmScore = 5.8;
  } else if (count === 1) {
    llmScore = 4.0;
  } else {
    llmScore = 2.5;
  }

  const pointsAwarded = Math.round((llmScore / 10) * params.maxPoints);

  const feedback =
    count >= 6
      ? `Strong technical explanation covering ${count}/7 core concepts. Add AWS Bedrock keys in .env for full semantic LLM grading.`
      : `Matched ${count}/7 target keywords. Try explaining ${missingKeywords
          .slice(0, 3)
          .join(", ")} for a higher score. (Running in keyword preview mode until Bedrock keys are configured.)`;

  return {
    llmScore,
    pointsAwarded,
    matchedKeywords,
    missingKeywords,
    feedback,
    evaluationSource: "FALLBACK_KEYWORD",
  };
}

/**
 * Evaluates a user's core theory answer against the question's 7 target keywords
 * using Amazon Bedrock Converse API, with graceful keyword fallback when AWS
 * keys are not configured yet.
 */
export async function evaluateCoreAnswer(params: {
  questionPrompt: string;
  keywords: string[];
  userAnswer: string;
  maxPoints: number;
}): Promise<CoreEvaluationResult> {
  if (!hasBedrockCredentials()) {
    return evaluateWithKeywordFallback({
      answer: params.userAnswer,
      keywords: params.keywords,
      maxPoints: params.maxPoints,
    });
  }

  const region = process.env.AWS_REGION?.trim() || "us-east-1";
  const modelId =
    process.env.BEDROCK_MODEL_ID?.trim() ||
    "anthropic.claude-3-5-sonnet-20241022-v2:0";

  const client = new BedrockRuntimeClient({
    region,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!.trim(),
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!.trim(),
    },
  });

  const systemPrompt = `You are a strict computer science interviewer grading a student's written answer.
Evaluate the student's answer semantically against the question and the 7 target evaluation keywords.
Accept accurate paraphrases of a keyword concept even if the exact wording differs slightly.
Respond with ONLY valid JSON matching this exact schema:
{
  "scoreOutOf10": <number between 0 and 10>,
  "matchedKeywords": [<strings from the provided keywords list that were covered>],
  "missingKeywords": [<strings from the provided keywords list that were missed>],
  "feedback": "<2 concise sentences of constructive technical feedback>"
}`;

  const userMessage = `Question:
${params.questionPrompt}

Target Keywords (7):
${params.keywords.map((k, i) => `${i + 1}. ${k}`).join("\n")}

Student Answer:
${params.userAnswer}`;

  try {
    const command = new ConverseCommand({
      modelId,
      system: [{ text: systemPrompt }],
      messages: [
        {
          role: "user",
          content: [{ text: userMessage }],
        },
      ],
      inferenceConfig: {
        temperature: 0.1,
        maxTokens: 450,
      },
    });

    const response = await client.send(command);
    const rawText =
      response.output?.message?.content
        ?.map((block) => ("text" in block ? block.text ?? "" : ""))
        .join("") ?? "";

    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Bedrock response did not contain JSON");
    }

    const parsed = JSON.parse(jsonMatch[0]) as {
      scoreOutOf10?: number;
      matchedKeywords?: string[];
      missingKeywords?: string[];
      feedback?: string;
    };

    const clampedScore = Math.max(
      0,
      Math.min(10, Number(parsed.scoreOutOf10 ?? 0))
    );
    const pointsAwarded = Math.round((clampedScore / 10) * params.maxPoints);

    return {
      llmScore: Number(clampedScore.toFixed(1)),
      pointsAwarded,
      matchedKeywords: Array.isArray(parsed.matchedKeywords)
        ? parsed.matchedKeywords
        : [],
      missingKeywords: Array.isArray(parsed.missingKeywords)
        ? parsed.missingKeywords
        : params.keywords,
      feedback:
        typeof parsed.feedback === "string" && parsed.feedback.trim().length > 0
          ? parsed.feedback.trim()
          : "Evaluated by Amazon Bedrock.",
      evaluationSource: "BEDROCK",
    };
  } catch (err) {
    console.error("[evaluateCoreAnswer] Bedrock call failed, using fallback:", err);
    return evaluateWithKeywordFallback({
      answer: params.userAnswer,
      keywords: params.keywords,
      maxPoints: params.maxPoints,
    });
  }
}
