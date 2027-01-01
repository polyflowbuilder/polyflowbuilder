import util from 'util';
import { format, createLogger, transports } from 'winston';
import type { LoggerOptions } from 'winston';

// see https://github.com/winstonjs/winston/issues/1427#issuecomment-811184784
const combineMessageAndSplatFormat = format((info) => {
  //combine message and args if any
  info.message = util.formatWithOptions(
    { colors: true },
    info.message,
    ...((info[Symbol.for('splat') as unknown as keyof typeof info] as unknown[] | undefined) ?? [])
  );
  return info;
});

function createLoggerConfig(source: string): LoggerOptions {
  return {
    level: 'verbose',
    // confirmed bug in the rule, not in winston's typings: with esModuleInterop,
    // TS clones the class symbol for each `import * as` of an `export =` class
    // (winston-transport), so the rule's identity comparison fails for every
    // winston transport. tracked upstream in
    // typescript-eslint/typescript-eslint#13234 (fix attempt: PR #13461,
    // closed unmerged 2026-12-31; a follow-up PR was promised).
    // TODO: remove this disable once the rule fix is released
    // eslint-disable-next-line @typescript-eslint/no-unsafe-class-instance-assignment
    transports: [new transports.Console()],
    format: format.combine(
      combineMessageAndSplatFormat(),
      format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss'
      }),
      ...(process.env.NODE_ENV === 'production'
        ? [format.uncolorize()]
        : [
            format.colorize({
              level: true
            })
          ]),
      format.printf(
        (info) => `[${info.level}] [${source}] [${String(info.timestamp)}]: ${String(info.message)}`
      )
    ),
    handleExceptions: true,
    exitOnError: false
  };
}

export function initLogger(source: string) {
  const loggerConfig = createLoggerConfig(source);
  return createLogger(loggerConfig);
}
