import React, {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';

/**
 * Loads the local OFL webfonts (Inter, Inter Tight, JetBrains Mono, Poppins)
 * before any frame is captured, using Remotion's delayRender API.
 */
export const Fonts: React.FC = () => {
  const [handle] = useState(() => delayRender('Loading local OFL fonts'));

  useEffect(() => {
    const f = (name: string) => staticFile(`fonts/${name}`);
    const css = `
      @font-face { font-family: 'Inter'; font-weight: 500; font-style: normal; font-display: swap; src: url('${f('inter-500-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'Inter'; font-weight: 600; font-style: normal; font-display: swap; src: url('${f('inter-600-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'Inter'; font-weight: 700; font-style: normal; font-display: swap; src: url('${f('inter-700-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'Inter Tight'; font-weight: 700; font-style: normal; font-display: swap; src: url('${f('inter-tight-latin-700-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'Inter Tight'; font-weight: 800; font-style: normal; font-display: swap; src: url('${f('inter-tight-latin-800-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'JetBrains Mono'; font-weight: 500; font-style: normal; font-display: swap; src: url('${f('jetbrains-mono-latin-500-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'Poppins'; font-weight: 500; font-style: normal; font-display: swap; src: url('${f('poppins-latin-500-normal.woff2')}') format('woff2'); }
      @font-face { font-family: 'Poppins'; font-weight: 600; font-style: normal; font-display: swap; src: url('${f('poppins-latin-600-normal.woff2')}') format('woff2'); }
    `;
    const style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    const loads = [
      '500 24px "Inter"', '600 24px "Inter"', '700 24px "Inter"',
      '700 24px "Inter Tight"', '800 24px "Inter Tight"',
      '500 24px "JetBrains Mono"', '500 24px "Poppins"', '600 24px "Poppins"',
    ].map((font) => document.fonts.load(font, 'GOLDSBORO 1961 SAFE'));
    Promise.all(loads)
      .then(() => continueRender(handle))
      .catch((err) => {
        console.error('font load error', err);
        continueRender(handle);
      });
  }, [handle]);

  return null;
};
