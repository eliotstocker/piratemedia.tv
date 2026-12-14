'use strict';

const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const UNDERLINE = '\x1b[4m';

const fg = (r, g, b) => `\x1b[38;2;${r};${g};${b}m`;
const oscLink = (url, text) => `\x1b]8;;${url}\x07${text}\x1b]8;;\x07`;

function lerpColor(stops, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const scaled = clamped * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const local = scaled - idx;
    const a = stops[idx];
    const b = stops[idx + 1];
    return [
        Math.round(a[0] + (b[0] - a[0]) * local),
        Math.round(a[1] + (b[1] - a[1]) * local),
        Math.round(a[2] + (b[2] - a[2]) * local),
    ];
}

function gradientText(text, stops, prefix = '') {
    const chars = Array.from(text);
    const span = Math.max(1, chars.length - 1);
    return prefix + chars.map((ch, i) => {
        if(ch === ' ') {
            return ' ';
        }
        const [r, g, b] = lerpColor(stops, i / span);
        return `${fg(r, g, b)}${ch}`;
    }).join('') + RESET;
}

class StackR extends Shell.Command {
    run() {
        const origin = typeof window !== 'undefined' && window.location && window.location.origin
            ? window.location.origin
            : 'https://piratemedia.tv';
        const url = `${origin}/stackr/`;

        if(this.arguments.includes('--open') || this.arguments.includes('open')) {
            if(typeof window !== 'undefined') {
                window.open(url, '_blank', 'noopener,noreferrer');
            }
            return Promise.resolve(`Opening ${url}`);
        }

        const stops = [
            [255, 110, 199],
            [168, 85, 247],
            [255, 165, 0],
        ];

        const bar1 = `${fg(255, 110, 199)}┃${RESET}`;
        const bar2 = `${fg(168, 85, 247)}┃${RESET}`;
        const bar3 = `${fg(255, 165, 0)}┃${RESET}`;

        const brand = gradientText('◆ *stac.kr', stops, BOLD);
        const title = `${bar1}  ${brand} ${fg(130, 124, 166)}·${RESET} ${fg(243, 241, 255)}AI Native. Human Centric.${RESET}`;
        const desc = `${bar2}  ${fg(166, 160, 194)}Tools for local stacks, metarepos, GitOps & MCP.${RESET}`;
        const link = oscLink(url, `${UNDERLINE}${fg(6, 182, 212)}piratemedia.tv/stackr ↗${RESET}`);
        const cta = `${bar3}  ${fg(255, 110, 199)}Explore:${RESET} ${link}`;

        return Promise.resolve(['', title, desc, cta, ''].join('\n'));
    }
}

module.exports = StackR;
