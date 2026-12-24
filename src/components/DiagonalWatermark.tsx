import React, { useMemo } from 'react';
import { readSavedCmsText } from '../lib/cmsStore';

function escapeSvgText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildSvgDataUri(
  text: string,
  opts: {
    width: number;
    height: number;
    angle: number;
    color: string;
    opacity: number;
    fontSize: number;
  },
): string {
  const safe = escapeSvgText(text.toUpperCase());
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${opts.width}" height="${opts.height}" viewBox="0 0 ${opts.width} ${opts.height}">` +
    `<g transform="rotate(${opts.angle} ${opts.width / 2} ${opts.height / 2})">` +
    `<text x="${opts.width / 2}" y="${opts.height / 2 + 5}" text-anchor="middle" fill="${opts.color}" fill-opacity="${opts.opacity}" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="${opts.fontSize}" letter-spacing="1.5">${safe}</text>` +
    `</g>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const DiagonalWatermark: React.FC<{
  variant?: 'page' | 'card';
  enabled?: boolean;
  intense?: boolean;
}> = ({ variant = 'page', enabled = true, intense = false }) => {
  const label = readSavedCmsText('watermarkText', 'PT ARTHA DIGITAL WORKS');

  const uris = useMemo(() => {
    if (variant === 'card') {
      return {
        light: buildSvgDataUri(label, {
          width: intense ? 240 : 300,
          height: intense ? 115 : 150,
          angle: -22,
          color: '#15803D',
          opacity: intense ? 0.14 : 0.065,
          fontSize: intense ? 13 : 12,
        }),
        dark: buildSvgDataUri(label, {
          width: intense ? 240 : 300,
          height: intense ? 115 : 150,
          angle: -22,
          color: '#FFFFFF',
          opacity: intense ? 0.12 : 0.055,
          fontSize: intense ? 13 : 12,
        }),
      };
    }
    return {
      light: buildSvgDataUri(label, {
        width: intense ? 280 : 380,
        height: intense ? 140 : 210,
        angle: -24,
        color: intense ? '#15803D' : '#FFFFFF',
        opacity: intense ? 0.18 : 0.82,
        fontSize: intense ? 14 : 14,
      }),
      dark: buildSvgDataUri(label, {
        width: intense ? 280 : 380,
        height: intense ? 140 : 210,
        angle: -24,
        color: '#FFFFFF',
        opacity: intense ? 0.18 : 0.11,
        fontSize: intense ? 14 : 14,
      }),
    };
  }, [label, variant, intense]);

  if (!enabled) return null;

  if (variant === 'card') {
    return (
      <div
        aria-hidden="true"
        data-testid="card-diagonal-watermark"
        className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden rounded-2xl"
      >
        <div
          className="w-full h-full dark:hidden bg-repeat"
          style={{ backgroundImage: uris.light }}
        />
        <div
          className="w-full h-full hidden dark:block bg-repeat"
          style={{ backgroundImage: uris.dark }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-testid="diagonal-watermark"
      className="fixed inset-0 z-0 pointer-events-none select-none overflow-hidden"
    >
      <div
        className="w-full h-full dark:hidden bg-repeat"
        style={{ backgroundImage: uris.light }}
      />
      <div
        className="w-full h-full hidden dark:block bg-repeat"
        style={{ backgroundImage: uris.dark }}
      />
    </div>
  );
};
