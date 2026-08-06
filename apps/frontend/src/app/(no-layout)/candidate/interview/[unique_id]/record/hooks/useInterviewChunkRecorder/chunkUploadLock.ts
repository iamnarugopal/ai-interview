let uploadChain: Promise<unknown> = Promise.resolve();

export const withChunkUploadLock = <T>(task: () => Promise<T>): Promise<T> => {
  const run = uploadChain.then(task, task);

  uploadChain = run.then(
    () => undefined,
    () => undefined,
  );

  return run;
};
