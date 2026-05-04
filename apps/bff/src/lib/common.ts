export const tryCatch = <T>(
  fn: () => Promise<T>,
): Promise<[Error | null, T | null]> =>
  fn()
    .then((data) => [null, data] as [null, T])
    .catch((err) => [err as Error, null] as [Error, null]);

export const tryCatchSync = <T>(fn: () => T): [Error | null, T | null] => {
  try {
    const data = fn();
    return [null, data] as [null, T];
  } catch (err) {
    return [err as Error, null] as [Error, null];
  }
};
