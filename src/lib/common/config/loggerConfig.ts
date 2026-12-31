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
    // winston's own type declarations (ConsoleTransportInstance extends the
    // Transport namespace) don't satisfy TS 6's class instance-identity check;
    // this is a false positive in winston's typings, not in our code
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
