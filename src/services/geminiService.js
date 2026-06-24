/**
 * Service to communicate with Google's Gemini API client-side.
 */

// Fallback high-quality mock responses for Demo Mode
const MOCK_EVALUATIONS = {
  short: {
    score: 45,
    scores: { communication: 50, content: 40, structure: 45 },
    strengths: ["You attempted to answer the question directly."],
    weaknesses: [
      "Your response is extremely brief. Try to elaborate on your experiences.",
      "Lacks structural framework. For behavioral questions, use the STAR method (Situation, Task, Action, Result).",
      "Missing specific technical details or measurable outcomes of your actions."
    ],
    polished: "A stronger answer would sound like: 'In my last role, when faced with [Problem], I was responsible for [Task]. To resolve this, I took [Action 1] and [Action 2]. As a result, we achieved [Quantifiable Result, e.g., a 20% increase in performance].'"
  },
  medium: {
    score: 75,
    scores: { communication: 80, content: 70, structure: 75 },
    strengths: [
      "Good explanation of the situation and what needed to be done.",
      "Clear communication style and appropriate professional vocabulary."
    ],
    weaknesses: [
      "The result of your actions could be more impact-oriented. Did you save time, improve latency, or increase revenue?",
      "Could go deeper into the technical 'how' of your actions."
    ],
    polished: "Here is a refined version: 'I encountered a challenge where [Describe Situation]. I led the effort to [Describe Action], specifically utilizing [Tool/Tech] to address the core issue. By doing so, I not only solved the immediate issue but automated the process, resulting in [Quantifiable Result].'"
  },
  long: {
    score: 92,
    scores: { communication: 95, content: 90, structure: 92 },
    strengths: [
      "Excellent use of the STAR method to structure your answer.",
      "Clear articulation of the problem, your personal contributions, and the tech stack used.",
      "Great business value mapping—you clearly connected your actions to a successful outcome."
    ],
    weaknesses: [
      "Minor point: You could make your intro slightly more concise to keep the interviewer fully engaged from the start.",
      "Explain slightly more about what you learned or what you would do differently next time."
    ],
    polished: "Your answer is outstanding. To make it absolute perfection: 'When [Situation occurred], I immediately analyzed [Specifics]. My key action was implementing [Technology/Methodology], which resolved the block. The outcome was a [Result %] improvement. Reflecting on this, the experience taught me the importance of [Key Takeaway], which I now apply to all my engineering workflows.'"
  }
};

const MOCK_COACH_RESPONSES = [
  "That's a very common question! When preparing, remember to keep your answers structured. What specific role are you targeting?",
  "A great way to answer 'Tell me about yourself' is to use the Present-Past-Future framework: outline your current role, briefly highlight past accomplishments, and explain why you're excited about this future opportunity.",
  "When explaining a gap on your resume, be honest, positive, and focus on growth. Mention what you did during the gap (e.g. self-study, freelance, personal projects, family care) and pivot back to why you're ready for this role now.",
  "At the end of an interview, always ask questions that show you're thinking like a future team member, such as: 'What does a typical day look like?', 'What is the biggest challenge the team is facing right now?', or 'How does the team handle code reviews?'"
];

/**
 * Base method to call Gemini API
 */
async function callGemini(prompt, systemInstruction, apiKey, model = "gemini-1.5-flash") {
  if (!apiKey) {
    throw new Error("API Key is missing. Please configure it in Settings.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const requestBody = {
    contents: [
      {
        parts: [
          { text: prompt }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 2048,
    }
  };

  // Add system instruction if supported and provided
  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [
        { text: systemInstruction }
      ]
    };
  }

  // Force JSON response if we need it (for evaluation)
  if (prompt.includes("JSON")) {
    requestBody.generationConfig.responseMimeType = "application/json";
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message = errorData.error?.message || `HTTP ${response.status} ${response.statusText}`;
      throw new Error(`Gemini API Error: ${message}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    
    if (!responseText) {
      throw new Error("Received empty response from Gemini API.");
    }
    
    return responseText;
  } catch (error) {
    console.error("Gemini API Call Failed:", error);
    throw error;
  }
}

/**
 * Evaluates a candidate's answer to an interview question
 */
export async function evaluateAnswer(question, answer, role, level, apiKey, model) {
  // If no API Key, return mock evaluation based on answer length and content
  if (!apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate delay
    const words = answer.trim().split(/\s+/).filter(Boolean).length;
    if (words < 15) return MOCK_EVALUATIONS.short;
    if (words < 60) return MOCK_EVALUATIONS.medium;
    return MOCK_EVALUATIONS.long;
  }

  const systemInstruction = `You are an expert interview coach and senior technical recruiter. Evaluate the candidate's response to the interview question.
Provide constructive, direct, and encouraging feedback.
You MUST respond in JSON format with the following keys:
{
  "score": (number from 0 to 100 representing overall quality),
  "scores": {
    "communication": (number 0-100),
    "content": (number 0-100),
    "structure": (number 0-100)
  },
  "strengths": [array of strings describing what they did well],
  "weaknesses": [array of strings describing areas to improve],
  "polished": (string representing a professional, polished version of how they could have answered using the same experience/points they provided)
}`;

  const prompt = `
Context:
- Target Role: ${role}
- Target Level: ${level}
- Interview Question: "${question}"
- Candidate's Answer: "${answer}"

Analyze the candidate's answer. Grade it objectively. Pay attention to structure (e.g. STAR method for behavioral, technical correctness for design/coding, conciseness for general). Output ONLY valid JSON matching the specified structure.`;

  try {
    const jsonString = await callGemini(prompt, systemInstruction, apiKey, model);
    // Find JSON boundaries in case model wrapped it in markdown code blocks
    const startIdx = jsonString.indexOf("{");
    const endIdx = jsonString.lastIndexOf("}");
    if (startIdx === -1 || endIdx === -1) {
      throw new Error("Failed to parse JSON response from model.");
    }
    const cleanJson = jsonString.substring(startIdx, endIdx + 1);
    return JSON.parse(cleanJson);
  } catch (e) {
    console.error("Failed to parse evaluation response:", e);
    // Return a structured fallback
    return {
      score: 70,
      scores: { communication: 70, content: 70, structure: 70 },
      strengths: ["Successfully provided an answer."],
      weaknesses: ["AI was unable to parse the detailed breakdown. Please try again or check your API key."],
      polished: "Try re-submitting your response to generate a polished suggestion."
    };
  }
}

/**
 * Chat conversation with the AI Coach
 */
export async function askCoach(chatHistory, userMessage, apiKey, model) {
  if (!apiKey) {
    await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate delay
    // Return a random response from mock answers
    const randomIdx = Math.floor(Math.random() * MOCK_COACH_RESPONSES.length);
    return MOCK_COACH_RESPONSES[randomIdx] + " (Note: Enter a Gemini API Key in Settings to get dynamic AI answers!)";
  }

  const systemInstruction = `You are "Coach Jordan", an empathetic, highly skilled, and professional AI Interview Coach. 
Your goal is to help candidates succeed in their job search.
You help them prepare answers, review resume bullets, explain concepts, practice negotiations, and build confidence.
Keep your responses formatting clean, using bullet points for readability. Be direct, encouraging, and highly practical.`;

  // Format history for the prompt
  // Since we are using standard generateContent, we can feed the conversation history in the text prompt
  let promptHistory = "";
  chatHistory.slice(-10).forEach(msg => {
    promptHistory += `${msg.sender === 'user' ? 'Candidate' : 'Coach Jordan'}: ${msg.text}\n\n`;
  });
  
  const prompt = `${promptHistory}Candidate: ${userMessage}\n\nCoach Jordan:`;

  return await callGemini(prompt, systemInstruction, apiKey, model);
}

/**
 * Generates custom interview questions based on role and difficulty
 */
export async function generateCustomQuestions(role, level, type, count = 3, apiKey, model) {
  if (!apiKey) {
    // If no API Key, return standard static questions
    return null;
  }

  const systemInstruction = `You are a professional hiring manager. Generate a list of standard interview questions for the specified role, level, and type.
Output your response ONLY in JSON format matching this structure:
{
  "questions": [
    {
      "id": "q1",
      "text": "Question text here",
      "category": "Behavioral" or "Technical" or "System Design" or "HR",
      "tip": "Short actionable tip on how to answer this",
      "sample": "Brief sample answer"
    }
  ]
}`;

  const prompt = `Generate ${count} ${type} interview questions for a ${level} level ${role}. Respond ONLY with a valid JSON array of questions inside a "questions" key.`;

  try {
    const jsonString = await callGemini(prompt, systemInstruction, apiKey, model);
    const startIdx = jsonString.indexOf("{");
    const endIdx = jsonString.lastIndexOf("}");
    const cleanJson = jsonString.substring(startIdx, endIdx + 1);
    const result = JSON.parse(cleanJson);
    return result.questions;
  } catch (e) {
    console.error("Failed to generate custom questions:", e);
    return null;
  }
}
