/** Debug bridge exposed by src/main.ts so automated tests can drive the game. */
interface Window {
  __LB: {
    version: string;
    state: string;
    paused: boolean;
    progress: Record<string, any>;
    session: unknown;
    result: unknown;
    setTimeScale(v: number): void;
    getTimeScale(): number;
    advance(seconds: number): void;
    snapshot(): any;
    projectCustomer(id: string): { x: number; y: number; visible: boolean } | null;
    projectStation(id: string, slot: number): { x: number; y: number; visible: boolean };
    projectDish(index: number): { x: number; y: number; visible: boolean };
    giveMoney(n: number): void;
    setDay(n: number): void;
    forceSpawn(): boolean;
    endDay(): void;
    unlockAll(): void;
    world: any;
    lockCamera(x: number, y: number, z: number, tx: number, ty: number, tz: number): void;
    unlockCamera(): void;
    queueSlots: { x: number; y: number; z: number }[];
    archetypes: string[];
    save(): void;
    buyUpgrade(id: string): void;
    cookTimeFor(item: string): number;
    setQuality(q: 'high' | 'low'): void;
    autoServe(): boolean;
  };
  __LB__: Window['__LB'];
}
