export {};

declare global {
  interface Window {
    __controlsTest?: {
      getYaw: () => number;
      getSpeed: () => number;
      getPosition: () => { x: number; z: number; y: number };
      setKeys: (codes: string[]) => void;
      setSteer?: (v: number) => void;
    };
  }
}
