"use client";
import { createElement, forwardRef, useEffect, useRef } from 'react';
import { AuraGlow } from './index.js';
/** A shape filled with flowing colour. The ref is the engine once the page has loaded, or null where WebGL2 is missing. */
export const Aura = forwardRef(function Aura({ label, playing = true, from = 0, className, style, ...options }, ref) {
    const box = useRef(null);
    const engine = useRef(null);
    const latest = useRef({ options, ref, playing, from });
    latest.current = { options, ref, playing, from };
    const run = (to) => { if (latest.current.playing && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        to.play();
    else
        to.stop(); };
    useEffect(() => {
        const place = box.current, canvas = document.createElement('canvas'); // a new one every time: a canvas cannot be used again after dispose()
        canvas.style.cssText = 'display:block;width:100%;height:100%';
        place.replaceChildren(canvas);
        let aura;
        try {
            aura = new AuraGlow(canvas, latest.current.options);
        }
        catch {
            const { shape } = latest.current.options;
            place.textContent = typeof shape === 'string' ? shape : shape && typeof shape === 'object' && 'text' in shape ? shape.text : '';
            return;
        }
        const give = (to) => { engine.current = to; const { ref } = latest.current; if (typeof ref === 'function')
            ref(to);
        else if (ref)
            ref.current = to; };
        give(aura);
        aura.render(latest.current.from);
        run(aura);
        return () => { give(null); aura.dispose(); canvas.remove(); };
    }, []);
    useEffect(() => { if (engine.current)
        run(engine.current); }, [playing]);
    const { maxRatio, shape, ...plain } = options;
    const simple = shape === undefined || typeof shape === 'string' || (typeof shape === 'object' && !('image' in shape));
    const form = simple ? JSON.stringify(shape) : shape; // a new object with the same words is the same shape
    const key = JSON.stringify(plain);
    const first = useRef({ form, key });
    useEffect(() => {
        const old = first.current;
        if (old.form === form && old.key === key)
            return;
        first.current = { form, key };
        engine.current?.set({ ...latest.current.options, ...(old.form === form ? { shape: undefined } : {}) });
    }, [form, key]);
    return createElement('div', { ref: box, className, style, ...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }) });
});
