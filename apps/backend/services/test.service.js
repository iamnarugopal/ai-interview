import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
import { GoogleGenAI } from "@google/genai";

export default function testService(app) {
  const elevenlabs = new ElevenLabsClient({
    apiKey: app.config.ELEVENLABS_API_KEY,
  });

  const gemini = new GoogleGenAI({
    apiKey: app.config.GEMINI_API_KEY,
  });

  const service = {
    testTTS: async (candidate, body) => {
      try {
        const { text } = body;

        if (!text?.trim()) {
          throw new Error("Text is required");
        }

        const audio = await elevenlabs.textToSpeech.convert(
          app.config.ELEVENLABS_VOICE_ID,
          {
            text: text.trim(),
            modelId: "eleven_flash_v2_5",
            outputFormat: "mp3_44100_128",
          },
        );

        const reader = audio.getReader();

        const chunks = [];

        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          chunks.push(Buffer.from(value));
        }

        const audioBuffer = Buffer.concat(chunks);

        app.log.info({
          audioSize: audioBuffer.length,
        });

        return audioBuffer;
      } catch (error) {
        app.log.error(error, "ElevenLabs TTS error");
        throw error;
      }
    },
    testSTT: async (candidate, file) => {
      try {
        const buffer = await file.toBuffer();

        app.log.info({
          filename: file.filename,
          mimetype: file.mimetype,
          size: buffer.length,
        });

        const audioFile = new File(
          [buffer],
          file.filename || "recording.webm",
          {
            type: file.mimetype || "video/webm",
          },
        );

        const transcription = await elevenlabs.speechToText.convert({
          file: audioFile,
          modelId: "scribe_v2",
        });

        return {
          text: transcription.text,
          languageCode: transcription.languageCode,
          languageProbability: transcription.languageProbability,
        };
      } catch (error) {
        app.log.error(error, "ElevenLabs STT error");

        throw error;
      }
    },
    getRealtimeSTTToken: async (candidate) => {
      try {
        const response =
          await elevenlabs.tokens.singleUse.create("realtime_scribe");

        return {
          token: response.token,
        };
      } catch (error) {
        app.log.error(error, "ElevenLabs realtime STT token error");

        throw error;
      }
    },

    testGemini: async (candidate, body) => {
      try {
        const {
          jobTitle,
          jobDescription,
          experienceMin,
          experienceMax,
          previousQuestion,
          candidateAnswer,
        } = body;

        if (!jobTitle) {
          throw new Error("Job title is required");
        }

        if (!candidateAnswer) {
          throw new Error("Candidate answer is required");
        }

        const prompt = `
You are an AI technical interviewer conducting a job interview.

JOB DETAILS:
Job title: ${jobTitle}
Job description: ${jobDescription || "Not provided"}
Required experience: ${experienceMin || 0} - ${experienceMax || 0} years

PREVIOUS QUESTION:
${previousQuestion || "This is the first interview question."}

CANDIDATE ANSWER:
${candidateAnswer}

Evaluate the candidate's answer and determine the most appropriate next interview question.

Rules:

- Evaluate only information relevant to the job.
- Score the answer from 0 to 10.
- Identify whether the answer is poor, average, good, or excellent.
- If the candidate's answer is incomplete but shows relevant knowledge, ask a follow-up question.
- If the answer demonstrates sufficient understanding, move to another relevant topic.
- Increase difficulty when the candidate demonstrates strong knowledge.
- Reduce difficulty when the candidate struggles.
- Never repeat the same question.
- Ask exactly one next question.
- Keep the next question concise and natural.
- Do not reveal the score or evaluation to the candidate.
`;

        const response = await gemini.models.generateContent({
          model: "gemini-3.5-flash",

          contents: prompt,

          config: {
            responseMimeType: "application/json",

            responseJsonSchema: {
              type: "object",

              properties: {
                evaluation: {
                  type: "object",

                  properties: {
                    score: {
                      type: "integer",
                      minimum: 0,
                      maximum: 10,
                    },

                    quality: {
                      type: "string",
                      enum: ["poor", "average", "good", "excellent"],
                    },

                    feedback: {
                      type: "string",
                    },
                  },

                  required: ["score", "quality", "feedback"],
                },

                nextAction: {
                  type: "string",
                  enum: ["follow_up", "new_topic"],
                },

                difficulty: {
                  type: "string",
                  enum: ["easy", "medium", "hard"],
                },

                nextQuestion: {
                  type: "string",
                },
              },

              required: [
                "evaluation",
                "nextAction",
                "difficulty",
                "nextQuestion",
              ],
            },
          },
        });

        const result = JSON.parse(response.text);

        app.log.info(
          {
            score: result.evaluation?.score,
            nextAction: result.nextAction,
            difficulty: result.difficulty,
          },
          "Gemini interview test",
        );

        return result;
      } catch (error) {
        app.log.error(error, "Gemini interview test error");

        throw error;
      }
    },
  };

  return service;
}
