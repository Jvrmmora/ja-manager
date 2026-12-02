import { describe, expect, it } from 'vitest';
import { getVideoPoster } from './videoPoster';

const BASE = 'https://res.cloudinary.com/demo/video/upload';

describe('getVideoPoster', () => {
  it('deriva la miniatura JPG de un video de Cloudinary', () => {
    expect(getVideoPoster(`${BASE}/v123/landing/clip.mp4`)).toBe(
      `${BASE}/so_10p,c_limit,w_1280,q_auto/v123/landing/clip.jpg`
    );
  });

  it('descarta la query y soporta rutas sin extensión', () => {
    expect(getVideoPoster(`${BASE}/v1/clip?x=1`)).toBe(
      `${BASE}/so_10p,c_limit,w_1280,q_auto/v1/clip.jpg`
    );
  });

  it('ignora URLs que no son videos de Cloudinary', () => {
    expect(getVideoPoster('https://youtube.com/watch?v=abc')).toBeUndefined();
    expect(getVideoPoster('https://example.com/clip.mp4')).toBeUndefined();
  });
});
