import { type Stop } from './reference.js';
export { colorAt, FILM, PALETTES, PROJECT, type Stop } from './reference.js';
type Picture = HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap;
/** Words. A web font is loaded before it is used. */
export interface TextShape {
    text: string; /** A CSS font family list. */
    font?: string;
    weight?: number;
    style?: 'normal' | 'italic'; /** Space between letters, in thousandths of the font size. */
    tracking?: number;
}
/** The `d` of an SVG path, and the box it was drawn in. */
export interface PathShape {
    path: string | readonly string[];
    box: readonly [x: number, y: number, width: number, height: number];
    rule?: CanvasFillRule;
}
/** A logo or icon. See-through pictures use what is not see-through, others use what is dark. */
export interface ImageShape {
    image: Picture; /** Use what is light instead. */
    invert?: boolean;
}
/** Upright stripes over the whole canvas: the curtain. `gap` is the space between them, as a part of a stripe. */
export interface StripeShape {
    stripes: number;
    gap?: number;
}
/** Draw it yourself, in any colour that is not see-through. */
export type DrawShape = (pen: CanvasRenderingContext2D, width: number, height: number) => void;
export type Shape = string | TextShape | PathShape | ImageShape | StripeShape | DrawShape;
export interface Settings {
    /** Seconds until the colours are back where they started. Less than 0 turns the other way. */
    turn: number;
    /** How far the edges run ahead of the middle, in seconds of the original. 0 is a plain gradient. */
    reach: number;
    /** Width of the glow from the edges inward. 1 fits the shape by itself. */
    inner: number;
    /** Glow around the shape, 0 to 1. The video has none, the project file has 1. */
    outer: number;
    /** Softness of the edge line, in pixels of the original, which has 4. */
    edge: number;
    /** How much the colours are bent, 1 is the original. */
    warp: number;
    /** Turns of the colours from the top to the bottom of the shape, as a part of the original. */
    wave: number;
    /** Softness of the colours, in pixels of the original. */
    blur: number;
    /** Wide light on top of the bright colours, 0 to 1. The project file has 1. */
    light: number;
    /** Film grain, 0 to 1. 0 is clean. The project file has 0.7. */
    grain: number;
    /** The wheel of colours: up to 16 stops, the last one joins the first. */
    palette: readonly Stop[];
    /** Part of the canvas that the shape fills. Stripes always fill it. */
    fit: number;
}
export interface Options extends Partial<Settings> {
    shape?: Shape;
    /** Most device pixels per CSS pixel. */
    maxRatio?: number;
}
/** The look of the video, with a little film grain. */
export declare const DEFAULTS: Readonly<Settings>;
/** The look of the project file: made for a black page. */
export declare const NIGHT: Readonly<Partial<Settings>>;
export declare class AuraGlow {
    readonly canvas: HTMLCanvasElement;
    /** Where the effect is, in seconds. */
    time: number;
    running: boolean;
    private settings;
    private shape;
    private maxRatio;
    private gl;
    private programs;
    private pool;
    private image;
    private grid;
    private paper;
    private parts;
    private wheel;
    private unit;
    private loop;
    private before;
    private speed;
    private seen;
    private shown;
    private sizes;
    private views;
    private lost;
    constructor(canvas: HTMLCanvasElement, options?: Options);
    /** Start the colours. They keep moving, and rest while the canvas is out of sight. */
    play({ speed }?: {
        speed?: number;
    }): void;
    stop(): void;
    /** Draw one moment. */
    render(seconds?: number): void;
    get(): Settings & {
        shape: Shape;
    };
    /** Change settings or the shape. The same moment is drawn again. */
    set(options: Omit<Options, 'maxRatio'>): void;
    /** Fit the canvas again. It happens by itself when the element changes size. */
    resize(): void;
    /** Free everything. The canvas cannot be used again after this. */
    dispose(): void;
    private wake;
    private step;
    private assign;
    private words;
    private fetchFont;
    /** Returns the size of the shape: its height, and how thick its strokes are, in pixels. */
    private sketch;
    private trace;
    private build;
    private draw;
    private start;
    private onLost;
    private onBack;
    private empty;
    private smooth;
    private corners;
    private target;
    private soft;
    private pass;
}
