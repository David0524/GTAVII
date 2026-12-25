import { uniform, renderGroup } from 'three/tsl';

/**
 * A uniform the whole frame shares (clock, sun, night, wind). three puts a plain uniform() into every object's own
 * buffer, so one clock tick rewrites the buffer of every object whose material reads it (~160 a frame on High). In the
 * render group it is written once per pass. Only for values set between renders, never per object, and not for one an onBeforeRender
 * sets while a pass is drawn (the skin's eye and catch lights): the group is written by then, the value comes a picture late.
 */
export const frameUniform = ((...a: Parameters<typeof uniform>) => uniform(...a).setGroup(renderGroup)) as typeof uniform;
