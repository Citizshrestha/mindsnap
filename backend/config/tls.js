import tls from "node:tls";

export const tlsOptions = process.platform === "win32" && tls.getCACertificates
  ? { ca: [...tls.getCACertificates("default"), ...tls.getCACertificates("system")] }
  : undefined;
