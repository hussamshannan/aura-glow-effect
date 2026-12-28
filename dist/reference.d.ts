export declare const PROJECT: {
    /** Seconds for one turn of the wheel of colours: the project adds 120 degrees every second. */
    readonly turn: 3;
    /** Time Displacement: white is this many seconds ahead, black as many behind. */
    readonly reach: 1.4;
    /** Grey of the shape itself, and the strength of the white glows on it. */
    readonly fill: 0.6118;
    readonly strength: 0.75;
    readonly inner: 70;
    readonly outer: 150;
    /** The soft edge of the shape. */
    readonly edge: 4;
    /** Turbulent Displace and Fast Box Blur on the moving colours. */
    readonly warp: 191;
    readonly warpSize: 230;
    readonly blur: 40;
    /** The wide light on top: how bright a colour must be to shine, and how far it reaches. */
    readonly threshold: 0.698;
    readonly radius: 192;
};
export declare const FILM: {
    /** Height of the logo in the video, on a picture 1080 high. The colours turn once in 1080. */
    readonly height: 909;
    readonly wave: 1080;
    /** Bell curves as soft as the glows of the project, which stands 1.45 times larger in the video. For a shape as thick as the logo. */
    readonly thickness: 215;
    readonly inner: 41.4;
    readonly outer: 88.7;
    /** The warp of the colours is smooth noise: one direction in every corner of a grid. These were solved from the video, 13 px off in 1080. Corners that the video does not show are free. */
    readonly cell: 400;
    readonly shift: readonly [0.25, 0];
    readonly size: 8;
    readonly grid: readonly [-106, -106, 120, -90, 24, -148, 23, 148, -47, 143, 105, -107, 150, 5, 65, -135, 44, -143, -147, 30, -49, 142, -27, 148, -5, 150, -141, 51, -150, -4, -142, -49, 150, -4, 40, -145, -108, -104, 150, -10, 32, 146, 80, 127, -114, -97, 144, 41, 146, 33, -149, -14, -10, -5, 34, -62, -169, 21, 212, -168, 103, 62, -147, 32, 130, -75, -103, -109, -73, -51, 207, -81, -60, 44, -76, 91, 95, -158, 10, 120, -149, -13, -150, 3, -48, 50, 84, -22, 106, -192, 19, -47, -54, 73, 38, -114, 2, 150, 150, 11, 53, 140, -53, -140, -104, -59, 100, 67, 46, 143, -102, 110, 150, 4, 72, -131, 85, 124, -17, 149, 110, -102, -150, -9, 86, -123, -96, -115];
};
/** A colour, and its place on the wheel from 0 to 1. The end joins the start. */
export type Stop = readonly [at: number, color: string];
/** The colours saved in the project file. Only NIGHT uses them. */
export declare const PROJECT_COLORS: readonly Stop[];
export declare const PALETTES: {
    /** The colours of the video. */
    flame: Stop[];
    rose: Stop[];
    sea: Stop[];
    aurora: Stop[];
    violet: Stop[];
    gold: Stop[];
    mono: Stop[];
};
/** The colour at one place of the wheel, each channel from 0 to 1. */
export declare function colorAt(stops: readonly Stop[], at: number): number[];
export declare const WAVES = 8;
/**
 * The wheel as a sum of eight waves. A blur makes every wave weaker and does not mix them, so the slow part of the
 * effect, blurring the moving colours, is done once for each wave and never again while it moves.
 */
export declare function waves(stops: readonly Stop[], steps?: number): {
    mean: number[];
    cos: number[];
    sin: number[];
};
