/**
 * Builds the backend WebSocket endpoint for Cartesia STT proxy.
 */
export function getCartesiaSttSocketUrl(sessionUniqueId: string): string {
  const apiBasePath =
    process.env.NEXT_PUBLIC_API_BASEPATH || "http://localhost:5000/api";

  if (apiBasePath.startsWith("http://") || apiBasePath.startsWith("https://")) {
    const wsBase = apiBasePath.replace(/^http/, "ws");
    return `${wsBase}/candidate/interview/session/${sessionUniqueId}/stt`;
  }

  // Fallback if relative path is used
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  const cleanPath = apiBasePath.startsWith("/") ? apiBasePath : `/${apiBasePath}`;
  return `${protocol}//${host}${cleanPath}/candidate/interview/session/${sessionUniqueId}/stt`;
}

export function createCartesiaSttSocket(
  sessionUniqueId: string,
  accessToken: string,
): WebSocket {
  const socketUrl = getCartesiaSttSocketUrl(sessionUniqueId);
  // Browsers can't set headers on a WebSocket, so the token is sent as a subprotocol
  const socket = new WebSocket(socketUrl, ["bearer", accessToken]);
  socket.binaryType = "arraybuffer";
  return socket;
}