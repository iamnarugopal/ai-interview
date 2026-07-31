export const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const generateWithRetry = async (
  ai,
  options,
  app,
  maxRetries = 3,
) => {
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await ai.models.generateContent(options);
    } catch (error) {
      lastError = error;

      const status = error?.status;

      const retryable = [
        429,
        500,
        502,
        503,
        504,
      ].includes(status);

      app.log.warn(
        {
          status,
          attempt: attempt + 1,
          retryable,
          message: error?.message,
        },
        "Gemini request failed",
      );

      if (!retryable || attempt === maxRetries) {
        throw error;
      }

      const delay = 1000 * 2 ** attempt;

      app.log.warn(
        {
          attempt: attempt + 1,
          nextAttempt: attempt + 2,
          delay,
        },
        "Gemini unavailable, retrying",
      );

      await sleep(delay);
    }
  }

  throw lastError;
};

export const getInitialQuestion = (candidate, jobTitle) => {
  const firstName = candidate.first_name || "there";
  return (
    `Hi ${firstName}, welcome to your interview for the ` +
    `${jobTitle} position. It's great to have you here. ` +
    `To get started, could you briefly introduce yourself and tell me ` +
    `about your professional experience that's most relevant to this role?`
  );
};
