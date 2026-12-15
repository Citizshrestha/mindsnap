declare module 'simple-peer' {
  interface SimplePeerOptions {
    initiator?: boolean;
    trickle?: boolean;
    stream?: MediaStream;
    config?: RTCConfiguration;
  }

  class SimplePeer {
    constructor(options?: SimplePeerOptions);
    on(event: 'signal', callback: (signal: any) => void): void;
    on(event: 'stream', callback: (stream: MediaStream) => void): void;
    on(event: 'connect', callback: () => void): void;
    on(event: 'close', callback: () => void): void;
    on(event: 'error', callback: (err: Error) => void): void;
    on(event: 'data', callback: (data: any) => void): void;
    signal(data: any): void;
    send(data: any): void;
    destroy(): void;
  }

  namespace SimplePeer {
    interface Instance extends SimplePeer {}
  }

  export = SimplePeer;
}
