import pino from "pino";

const level =
  process.env.NODE_ENV === "production"
    ? "info"
    : "debug";

const logger = pino({
  level,

  timestamp: () =>
    `,"time":"${new Date().toISOString()}"`
});

export default logger;
