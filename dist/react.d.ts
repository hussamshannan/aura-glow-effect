import { type CSSProperties } from 'react';
import { AuraGlow, type Options } from './index.js';
export interface AuraProps extends Options {
    /** What it shows, for people who cannot see it. Leave it out for decoration. */
    label?: string;
    /** Set to false to hold still. */
    playing?: boolean;
    /** The moment to start with, in seconds. */
    from?: number;
    /** Give the element a size, here or in your CSS: the shape fits itself into it. */
    className?: string;
    style?: CSSProperties;
}
/** A shape filled with flowing colour. The ref is the engine once the page has loaded, or null where WebGL2 is missing. */
export declare const Aura: import("react").ForwardRefExoticComponent<AuraProps & import("react").RefAttributes<AuraGlow | null>>;
