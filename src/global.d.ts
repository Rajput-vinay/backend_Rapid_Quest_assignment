// src/global.d.ts
export {};

declare global {
  var io: import("socket.io").Server;
}
