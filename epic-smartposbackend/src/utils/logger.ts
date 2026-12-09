function write(level: "info" | "error", message: string, extra?: unknown) {
  const line = { time: new Date().toISOString(), level, message, extra };
  if (level === "error") console.error(JSON.stringify(line));
  else console.log(JSON.stringify(line));
}

export const logger = {
  info: (message: string, extra?: unknown) => write("info", message, extra),
  error: (message: string, extra?: unknown) => write("error", message, extra),
};
