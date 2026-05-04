type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

/**
 * Standardized JSON Logger replacing console.log
 * Ensures observability requirements are met for the Zero Trust Architecture.
 */
export const logger = {
  info: (message: string, context?: Record<string, any>) => log('INFO', message, context),
  error: (message: string, context?: Record<string, any>) => log('ERROR', message, context),
  warn: (message: string, context?: Record<string, any>) => log('WARN', message, context),
  debug: (message: string, context?: Record<string, any>) => {
    if (import.meta.env.DEV) log('DEBUG', message, context);
  }
};

function log(level: LogLevel, message: string, context?: Record<string, any>) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...context
  };

  // In development, pretty print to console.
  // In production, output strictly as JSON string (so ELK/Datadog parses correctly).
  if (import.meta.env.DEV) {
    if (level === 'ERROR') {
      // eslint-disable-next-line no-console
      console.error(`[${level}] ${message}`, context || '');
    } else if (level === 'WARN') {
      // eslint-disable-next-line no-console
      console.warn(`[${level}] ${message}`, context || '');
    } else {
      // eslint-disable-next-line no-console
      console.log(`[${level}] ${message}`, context || '');
    }
  } else {
    // eslint-disable-next-line no-console
    console.log(JSON.stringify(entry));
  }
}
