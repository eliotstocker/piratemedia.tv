'use strict';

// ANSI & OSC-8 helpers
const ESC = '\x1b[';
const CLEAR_SCREEN = '\x1b[2J\x1b[H';
const MOUSE_ON = '\x1b[?1000h\x1b[?1006h';
const MOUSE_OFF = '\x1b[?1000l\x1b[?1006l';
const SGR_MOUSE_RE = /^\x1b\[<(\d+);(\d+);(\d+)([Mm])$/;
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const UNDERLINE = '\x1b[4m';
const INVERT = '\x1b[7m';

const fgRgb = (r, g, b) => `\x1b[38;2;${r};${g};${b}m`;
const bgRgb = (r, g, b) => `\x1b[48;2;${r};${g};${b}m`;
const oscLink = (url, text) => `\x1b]8;;${url}\x07${text}\x1b]8;;\x07`;

// Strip ANSI SGR and OSC-8 hyperlink sequences to measure visible column width
const ANSI_RE = /\x1b\[[0-9;?]*[a-zA-Z]|\x1b\]8;;[^\x07]*\x07/g;
function visibleLength(str) {
    return str.replace(ANSI_RE, '').length;
}

// Truncate a string containing ANSI codes to at most `maxCols` visible characters
function truncateAnsi(str, maxCols) {
    if(maxCols <= 0) {
        return '';
    }
    let vis = 0;
    let i = 0;
    let out = '';
    let inOscLink = false;
    while(i < str.length && vis < maxCols) {
        if(str[i] === '\x1b') {
            // SGR / CSI sequence
            if(str[i + 1] === '[') {
                const end = str.slice(i).search(/[a-zA-Z]/);
                if(end !== -1) {
                    out += str.slice(i, i + end + 1);
                    i += end + 1;
                    continue;
                }
            }
            // OSC-8 sequence terminated by BEL (\x07)
            if(str[i + 1] === ']') {
                const bel = str.indexOf('\x07', i);
                if(bel !== -1) {
                    const seq = str.slice(i, bel + 1);
                    if(seq.startsWith('\x1b]8;;')) {
                        inOscLink = seq !== '\x1b]8;;\x07';
                    }
                    out += seq;
                    i = bel + 1;
                    continue;
                }
            }
        }
        out += str[i];
        vis++;
        i++;
    }
    return out + RESET + (inOscLink ? '\x1b]8;;\x07' : '');
}

function padAnsi(str, width) {
    const len = visibleLength(str);
    if (len > width) return truncateAnsi(str, width);
    return str + ' '.repeat(width - len);
}

function wrapText(text, width) {
    if (width <= 4) return [text.slice(0, Math.max(1, width))];
    const words = text.split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
        if (!current) {
            current = word;
        } else if (current.length + 1 + word.length <= width) {
            current += ' ' + word;
        } else {
            lines.push(current);
            current = word;
        }
    }
    if (current) lines.push(current);
    return lines;
}

const PROJECTS = [
    {
        id: 'vibestackr',
        name: 'VibeStackR',
        accent: [255, 110, 199],
        tagline: 'One Command. Local Stack For You and Your Agent.',
        description:
            'A portable TUI, task runner, and MCP server that brings up your local dev stack in dependency order, watches service liveness, wires up keyboard shortcuts, and lets your AI coding agent observe and control the stack.',
        highlights: [
            'Dependency-ordered local service orchestration',
            'Built-in liveness checks & interactive TUI controls',
            'MCP server for AI coding agent observability & control',
        ],
        website: 'https://vibestac.kr',
        github: 'https://github.com/eliotstocker/VibeStackR',
        banner: [
            `${BOLD}${fgRgb(255,110,199)}_  ${fgRgb(255,114,185)}_ ${fgRgb(255,116,176)}_ ${fgRgb(255,119,167)}_${fgRgb(255,120,163)}_${fgRgb(255,121,158)}_  ${fgRgb(255,125,145)}_${fgRgb(255,126,140)}_${fgRgb(255,128,136)}_${fgRgb(255,129,131)}_ ${fgRgb(255,131,122)}_${fgRgb(255,133,118)}_${fgRgb(255,134,113)}_${fgRgb(255,135,109)}_ ${fgRgb(255,138,100)}_${fgRgb(255,139,95)}_${fgRgb(255,140,90)}_ ${fgRgb(255,143,81)}_${fgRgb(255,144,77)}_${fgRgb(255,145,72)}_${fgRgb(255,146,68)}_ ${fgRgb(255,149,59)}_${fgRgb(255,150,54)}_${fgRgb(255,151,50)}_${fgRgb(255,153,45)}_ ${fgRgb(255,155,36)}_  ${fgRgb(255,159,23)}_ ${fgRgb(255,161,14)}_${fgRgb(255,163,9)}_${fgRgb(255,164,5)}_${fgRgb(255,165,0)}_${RESET}`,
            `${BOLD}${fgRgb(255,110,199)}|  ${fgRgb(255,114,185)}| ${fgRgb(255,116,176)}| ${fgRgb(255,119,167)}|${fgRgb(255,120,163)}_${fgRgb(255,121,158)}_${fgRgb(255,123,154)}] ${fgRgb(255,125,145)}|${fgRgb(255,126,140)}_${fgRgb(255,128,136)}_${fgRgb(255,129,131)}_ ${fgRgb(255,131,122)}[${fgRgb(255,133,118)}_${fgRgb(255,134,113)}_   ${fgRgb(255,139,95)}|  ${fgRgb(255,143,81)}|${fgRgb(255,144,77)}_${fgRgb(255,145,72)}_${fgRgb(255,146,68)}| ${fgRgb(255,149,59)}|    ${fgRgb(255,155,36)}|${fgRgb(255,156,32)}_${fgRgb(255,158,27)}/  ${fgRgb(255,161,14)}|${fgRgb(255,163,9)}_${fgRgb(255,164,5)}_${fgRgb(255,165,0)}/${RESET}`,
            `${BOLD} ${fgRgb(255,111,194)}\\${fgRgb(255,113,190)}/  ${fgRgb(255,116,176)}| ${fgRgb(255,119,167)}|${fgRgb(255,120,163)}_${fgRgb(255,121,158)}_${fgRgb(255,123,154)}] ${fgRgb(255,125,145)}|${fgRgb(255,126,140)}_${fgRgb(255,128,136)}_${fgRgb(255,129,131)}_ ${fgRgb(255,131,122)}_${fgRgb(255,133,118)}_${fgRgb(255,134,113)}_${fgRgb(255,135,109)}]  ${fgRgb(255,139,95)}|  ${fgRgb(255,143,81)}|  ${fgRgb(255,146,68)}| ${fgRgb(255,149,59)}|${fgRgb(255,150,54)}_${fgRgb(255,151,50)}_${fgRgb(255,153,45)}_ ${fgRgb(255,155,36)}| ${fgRgb(255,158,27)}\\${fgRgb(255,159,23)}_ ${fgRgb(255,161,14)}|  ${fgRgb(255,165,0)}\\${RESET}`,
        ],
    },
    {
        id: 'metastackr',
        name: 'MetaStackR',
        accent: [0, 255, 136],
        tagline: 'Multi-Repo Simplicity. Zero Submodule Friction.',
        description:
            'Meta-repo orchestration platform that automates cross-repo synchronization across Git submodules, enforces bottom-up atomic pushes, prevents pointer drift, and cascades stacked PR merges topologically.',
        highlights: [
            'Automated Git submodule synchronization & drift prevention',
            'Bottom-up atomic pushes across dependent repositories',
            'Topological cascading merges for stacked pull requests',
        ],
        website: 'https://metastac.kr',
        github: 'https://github.com/eliotstocker/MetaStackR',
        banner: [
            `${BOLD}${fgRgb(0,255,136)}_  ${fgRgb(16,252,129)}_ ${fgRgb(27,249,124)}_${fgRgb(33,248,121)}_${fgRgb(38,247,119)}_${fgRgb(43,246,116)}_ ${fgRgb(54,244,111)}_${fgRgb(60,243,109)}_${fgRgb(65,242,106)}_ ${fgRgb(76,239,101)}_${fgRgb(82,238,99)}_${fgRgb(87,237,96)}_${fgRgb(92,236,94)}_ ${fgRgb(103,234,89)}_${fgRgb(109,233,86)}_${fgRgb(114,232,84)}_${fgRgb(120,231,81)}_ ${fgRgb(130,228,76)}_${fgRgb(136,227,74)}_${fgRgb(141,226,71)}_ ${fgRgb(152,224,66)}_${fgRgb(158,223,64)}_${fgRgb(163,222,61)}_${fgRgb(168,221,59)}_ ${fgRgb(179,218,54)}_${fgRgb(185,217,51)}_${fgRgb(190,216,49)}_${fgRgb(196,215,46)}_ ${fgRgb(207,213,41)}_  ${fgRgb(223,210,34)}_ ${fgRgb(234,207,29)}_${fgRgb(239,206,26)}_${fgRgb(245,205,24)}_${fgRgb(250,204,21)}_${RESET}`,
            `${BOLD}${fgRgb(0,255,136)}|${fgRgb(5,254,134)}\\${fgRgb(11,253,131)}/${fgRgb(16,252,129)}| ${fgRgb(27,249,124)}|${fgRgb(33,248,121)}_${fgRgb(38,247,119)}_${fgRgb(43,246,116)}_  ${fgRgb(60,243,109)}|  ${fgRgb(76,239,101)}|${fgRgb(82,238,99)}_${fgRgb(87,237,96)}_${fgRgb(92,236,94)}| ${fgRgb(103,234,89)}[${fgRgb(109,233,86)}_${fgRgb(114,232,84)}_   ${fgRgb(136,227,74)}|  ${fgRgb(152,224,66)}|${fgRgb(158,223,64)}_${fgRgb(163,222,61)}_${fgRgb(168,221,59)}| ${fgRgb(179,218,54)}|    ${fgRgb(207,213,41)}|${fgRgb(212,212,39)}_${fgRgb(217,211,36)}/  ${fgRgb(234,207,29)}|${fgRgb(239,206,26)}_${fgRgb(245,205,24)}_${fgRgb(250,204,21)}/${RESET}`,
            `${BOLD}${fgRgb(0,255,136)}|  ${fgRgb(16,252,129)}| ${fgRgb(27,249,124)}|${fgRgb(33,248,121)}_${fgRgb(38,247,119)}_${fgRgb(43,246,116)}_  ${fgRgb(60,243,109)}|  ${fgRgb(76,239,101)}|  ${fgRgb(92,236,94)}| ${fgRgb(103,234,89)}_${fgRgb(109,233,86)}_${fgRgb(114,232,84)}_${fgRgb(120,231,81)}]  ${fgRgb(136,227,74)}|  ${fgRgb(152,224,66)}|  ${fgRgb(168,221,59)}| ${fgRgb(179,218,54)}|${fgRgb(185,217,51)}_${fgRgb(190,216,49)}_${fgRgb(196,215,46)}_ ${fgRgb(207,213,41)}| ${fgRgb(217,211,36)}\\${fgRgb(223,210,34)}_ ${fgRgb(234,207,29)}|  ${fgRgb(250,204,21)}\\${RESET}`,
        ],
    },
    {
        id: 'deploystackr',
        name: 'DeployStackr',
        accent: [168, 85, 247],
        tagline: 'The Lightweight GitOps Promotion Dashboard.',
        description:
            'ArgoCD is for Kubernetes; DeployStackr is for humans. Track versions, orchestrate environment promotions, and manage GitOps releases cleanly across your services.',
        highlights: [
            'Clear cross-environment version & release tracking',
            'Human-friendly GitOps environment promotion workflows',
            'Lightweight dashboard without Kubernetes-only lock-in',
        ],
        website: 'https://deploystac.kr',
        github: 'https://github.com/eliotstocker/deploystackr',
        banner: [
            `${BOLD}${fgRgb(168,85,247)}_${fgRgb(169,85,244)}_${fgRgb(171,84,242)}_  ${fgRgb(175,83,234)}_${fgRgb(176,83,231)}_${fgRgb(177,82,229)}_${fgRgb(178,82,226)}_ ${fgRgb(181,81,221)}_${fgRgb(182,81,218)}_${fgRgb(184,80,215)}_  ${fgRgb(188,79,207)}_    ${fgRgb(194,77,194)}_${fgRgb(196,77,192)}_${fgRgb(197,77,189)}_${fgRgb(198,76,186)}_ ${fgRgb(201,76,181)}_   ${fgRgb(206,74,171)}_ ${fgRgb(209,73,165)}_${fgRgb(210,73,163)}_${fgRgb(211,72,160)}_${fgRgb(213,72,157)}_ ${fgRgb(215,71,152)}_${fgRgb(216,71,149)}_${fgRgb(218,71,147)}_ ${fgRgb(220,70,141)}_${fgRgb(222,69,139)}_${fgRgb(223,69,136)}_${fgRgb(224,69,134)}_ ${fgRgb(227,68,128)}_${fgRgb(228,68,126)}_${fgRgb(230,67,123)}_${fgRgb(231,67,120)}_ ${fgRgb(234,66,115)}_  ${fgRgb(237,65,107)}_ ${fgRgb(240,64,102)}_${fgRgb(241,64,99)}_${fgRgb(243,63,97)}_${fgRgb(244,63,94)}_${RESET}`,
            `${BOLD}${fgRgb(168,85,247)}|  ${fgRgb(172,84,239)}\\ ${fgRgb(175,83,234)}|${fgRgb(176,83,231)}_${fgRgb(177,82,229)}_${fgRgb(178,82,226)}_ ${fgRgb(181,81,221)}|${fgRgb(182,81,218)}_${fgRgb(184,80,215)}_${fgRgb(185,80,213)}] ${fgRgb(188,79,207)}|    ${fgRgb(194,77,194)}|  ${fgRgb(198,76,186)}|  ${fgRgb(202,75,178)}\\${fgRgb(203,75,176)}_${fgRgb(205,74,173)}/  ${fgRgb(209,73,165)}[${fgRgb(210,73,163)}_${fgRgb(211,72,160)}_${fgRgb(213,72,157)}   ${fgRgb(216,71,149)}|  ${fgRgb(220,70,141)}|${fgRgb(222,69,139)}_${fgRgb(223,69,136)}_${fgRgb(224,69,134)}| ${fgRgb(227,68,128)}|    ${fgRgb(234,66,115)}|${fgRgb(235,66,112)}_${fgRgb(236,65,110)}/  ${fgRgb(240,64,102)}|${fgRgb(241,64,99)}_${fgRgb(243,63,97)}_${fgRgb(244,63,94)}/${RESET}`,
            `${BOLD}${fgRgb(168,85,247)}|${fgRgb(169,85,244)}_${fgRgb(171,84,242)}_${fgRgb(172,84,239)}/ ${fgRgb(175,83,234)}|${fgRgb(176,83,231)}_${fgRgb(177,82,229)}_${fgRgb(178,82,226)}_ ${fgRgb(181,81,221)}|    ${fgRgb(188,79,207)}|${fgRgb(189,79,205)}_${fgRgb(190,79,202)}_${fgRgb(192,78,200)}_ ${fgRgb(194,77,194)}|${fgRgb(196,77,192)}_${fgRgb(197,77,189)}_${fgRgb(198,76,186)}|   ${fgRgb(203,75,176)}|   ${fgRgb(209,73,165)}_${fgRgb(210,73,163)}_${fgRgb(211,72,160)}_${fgRgb(213,72,157)}]  ${fgRgb(216,71,149)}|  ${fgRgb(220,70,141)}|  ${fgRgb(224,69,134)}| ${fgRgb(227,68,128)}|${fgRgb(228,68,126)}_${fgRgb(230,67,123)}_${fgRgb(231,67,120)}_ ${fgRgb(234,66,115)}| ${fgRgb(236,65,110)}\\${fgRgb(237,65,107)}_ ${fgRgb(240,64,102)}|  ${fgRgb(244,63,94)}\\${RESET}`,
        ],
    },
    {
        id: 'vibebackr',
        name: 'VibeBackR',
        accent: [99, 102, 241],
        tagline: 'Instant Zero-Config Backend for AI Agents.',
        description:
            'Turns what you build in AI chat into real web apps anyone can use, with instant live hosting, Google & GitHub sign-in, document collections, semantic vector search, and persistent cloud storage via MCP and REST.',
        highlights: [
            'Instant live hosting with Google & GitHub OAuth built in',
            'Document collections & semantic vector search out of the box',
            'Persistent cloud storage exposed via both MCP and REST',
        ],
        website: 'https://vibebac.kr',
        github: 'https://github.com/eliotstocker/VibeBackR',
        banner: [
            `${BOLD}${fgRgb(99,102,241)}_  ${fgRgb(92,108,239)}_ ${fgRgb(87,112,237)}_ ${fgRgb(83,116,236)}_${fgRgb(80,118,235)}_${fgRgb(78,120,234)}_  ${fgRgb(71,126,232)}_${fgRgb(69,128,232)}_${fgRgb(66,130,231)}_${fgRgb(64,132,230)}_ ${fgRgb(59,136,229)}_${fgRgb(57,138,228)}_${fgRgb(55,140,227)}_  ${fgRgb(48,146,225)}_${fgRgb(46,148,224)}_${fgRgb(43,150,224)}_${fgRgb(41,152,223)}_ ${fgRgb(36,156,221)}_${fgRgb(34,158,221)}_${fgRgb(32,160,220)}_${fgRgb(29,162,219)}_ ${fgRgb(25,166,218)}_  ${fgRgb(18,172,216)}_ ${fgRgb(13,176,214)}_${fgRgb(11,178,213)}_${fgRgb(8,180,213)}_${fgRgb(6,182,212)}_${RESET}`,
            `${BOLD}${fgRgb(99,102,241)}|  ${fgRgb(92,108,239)}| ${fgRgb(87,112,237)}| ${fgRgb(83,116,236)}|${fgRgb(80,118,235)}_${fgRgb(78,120,234)}_${fgRgb(76,122,234)}] ${fgRgb(71,126,232)}|${fgRgb(69,128,232)}_${fgRgb(66,130,231)}_${fgRgb(64,132,230)}_ ${fgRgb(59,136,229)}|${fgRgb(57,138,228)}_${fgRgb(55,140,227)}_${fgRgb(53,142,227)}] ${fgRgb(48,146,225)}|${fgRgb(46,148,224)}_${fgRgb(43,150,224)}_${fgRgb(41,152,223)}| ${fgRgb(36,156,221)}|    ${fgRgb(25,166,218)}|${fgRgb(22,168,217)}_${fgRgb(20,170,216)}/  ${fgRgb(13,176,214)}|${fgRgb(11,178,213)}_${fgRgb(8,180,213)}_${fgRgb(6,182,212)}/${RESET}`,
            `${BOLD} ${fgRgb(97,104,240)}\\${fgRgb(94,106,240)}/  ${fgRgb(87,112,237)}| ${fgRgb(83,116,236)}|${fgRgb(80,118,235)}_${fgRgb(78,120,234)}_${fgRgb(76,122,234)}] ${fgRgb(71,126,232)}|${fgRgb(69,128,232)}_${fgRgb(66,130,231)}_${fgRgb(64,132,230)}_ ${fgRgb(59,136,229)}|${fgRgb(57,138,228)}_${fgRgb(55,140,227)}_${fgRgb(53,142,227)}] ${fgRgb(48,146,225)}|  ${fgRgb(41,152,223)}| ${fgRgb(36,156,221)}|${fgRgb(34,158,221)}_${fgRgb(32,160,220)}_${fgRgb(29,162,219)}_ ${fgRgb(25,166,218)}| ${fgRgb(20,170,216)}\\${fgRgb(18,172,216)}_ ${fgRgb(13,176,214)}|  ${fgRgb(6,182,212)}\\${RESET}`,
        ],
    },
    {
        id: 'webapp-operator',
        name: 'WebappOperator',
        accent: [0, 192, 255],
        tagline: 'GitHub Pages for Your Kubernetes Cluster.',
        description:
            'An efficient, Kubernetes-native operator for serving single-page web apps directly from OCI registry artifacts with sub-millisecond runtime config injection and automatic version rollout detection.',
        highlights: [
            'Serves SPAs directly from OCI registry artifacts in Kubernetes',
            'Sub-millisecond runtime config injection without rebuilding images',
            'Automatic version rollout detection and zero-downtime updates',
        ],
        website: null,
        github: 'https://github.com/eliotstocker/WebappOperator',
        banner: [
            [`              ${fgRgb(255,87,51)}_.${fgRgb(245,158,11)}/   `,                                                              '█   █ █▀▀ █▀▄ ▄▀▄ █▀▄ █▀▄'],
            [`        ${fgRgb(255,87,51)}_..--' ${fgRgb(245,158,11)}/    `,                                                              '█ █ █ █▀▀ █▀▄ █▀█ █▀▀ █▀▀'],
            [`  ${fgRgb(255,87,51)}.--' ${fgRgb(255,255,255)}••• ${fgRgb(50,108,229)}.-'${fgRgb(245,158,11)}/     `, '▀▄▀▄▀ ▀▀▀ ▀▀  ▀ ▀ ▀   ▀  '],
            [`   ${fgRgb(255,87,51)}\`-.  ${fgRgb(50,108,229)}.-'  ${fgRgb(245,158,11)}/      `,  '┌─┐┌─┐┌──┌─┐┌─┐─┬─┌─┐┌─┐ '],
            [`      ${fgRgb(50,108,229)}|${fgRgb(16,185,129)}/  ${fgRgb(245,158,11)}\`-/       `, '│ │├─┘├─ ├┬┘├─┤ │ │ │├┬┘ '],
            ['                    ',                                                                                            '└─┘╵  └──╵└─╵ ╵ ╵ └─┘╵└─ '],
        ].map(([logo, text], rowIdx) => {
            const chars = Array.from(text);
            const lastIdx = rowIdx < 3 ? 24 : 23;
            const styledText = chars.map((ch, col) => {
                if(ch === ' ') {
                    return ' ';
                }
                const t = Math.min(1, col / lastIdx);
                const r = Math.round(50 * (1 - t) + 0 * t);
                const g = Math.round(108 * (1 - t) + 212 * t);
                const b = Math.round(229 * (1 - t) + 255 * t);
                return `${fgRgb(r, g, b)}${ch}`;
            }).join('');
            return `${BOLD}${logo}${styledText}${RESET}`;
        }),
    },
    {
        id: 'brsh',
        name: 'brsh',
        accent: [250, 204, 21],
        tagline: 'A Full Interactive Terminal & Shell Right Inside the Browser.',
        description:
            'The browser-based terminal powering this site. Drop a real, scriptable command line into any web page—complete with files, pipes, mouse-driven full-screen apps, clickable links, and WebAssembly tools—or connect it straight to a live remote shell.',
        highlights: [
            'Familiar shell experience in the browser with files, pipes, aliases & scripting',
            'Interactive full-screen terminal apps with mouse support & clickable links (like this one!)',
            'Run WebAssembly tools locally or bridge directly to real remote terminals',
        ],
        website: 'https://eliotstocker.github.io/Brsh-JS/',
        github: 'https://github.com/eliotstocker/Brsh-JS',
        banner: [
            `${BOLD}${fgRgb(250,204,21)}┌──┐  ${fgRgb(74,222,128)}█${fgRgb(71,221,136)}▄${fgRgb(68,220,145)}▄ ${fgRgb(62,219,162)}█${fgRgb(59,218,170)}▀${fgRgb(56,217,179)}█ ${fgRgb(49,215,196)}█${fgRgb(46,214,204)}▀ ${fgRgb(40,213,221)}█ ${fgRgb(34,211,238)}█${RESET}`,
            `${BOLD}${fgRgb(250,204,21)}│${fgRgb(255,255,255)}>_${fgRgb(250,204,21)}│  ${fgRgb(74,222,128)}█${fgRgb(71,221,136)}▄${fgRgb(68,220,145)}█ ${fgRgb(62,219,162)}█${fgRgb(59,218,170)}▀${fgRgb(56,217,179)}▄ ${fgRgb(49,215,196)}▄${fgRgb(46,214,204)}█ ${fgRgb(40,213,221)}█${fgRgb(37,212,230)}▀${fgRgb(34,211,238)}█${RESET}`,
            `${BOLD}${fgRgb(250,204,21)}└──┘  ${fgRgb(74,222,128)}▀${fgRgb(71,221,136)}▀${fgRgb(68,220,145)}▀${fgRgb(65,219,153)}▀${fgRgb(62,219,162)}▀${fgRgb(59,218,170)}▀${fgRgb(56,217,179)}▀${fgRgb(52,216,187)}▀${fgRgb(49,215,196)}▀${fgRgb(46,214,204)}▀${fgRgb(43,214,213)}▀${fgRgb(40,213,221)}▀${fgRgb(37,212,230)}▀${fgRgb(34,211,238)}▀${RESET}`,
        ],
    },
    {
        id: 'vibos',
        name: 'VibOS',
        accent: [0, 180, 255],
        tagline: 'An AI-Native Operating System Built From Scratch (Not Linux).',
        description:
            'An experimental operating system with its own kernel, drivers, and sandboxed web-powered desktop—designed from the ground up around an AI assistant at its core. Ask it to build and install new apps on the fly, change system settings, manage windows, or automate web and desktop tasks.',
        highlights: [
            'Built-in AI assistant that builds and installs new apps on demand',
            'Control windows, system settings, and web or desktop tasks in plain English',
            'Zero Linux or borrowed OS—custom Rust kernel, drivers, desktop & audio',
            'Boots and runs natively on M1 Apple Silicon',
        ],
        website: null,
        github: null,
        banner: [
            '░░    ░░  ░░░░░░░░  ░░░░░░░    ░░░░░░    ░░░░░░ ',
            '▒▒    ▒▒     ▒▒     ▒▒    ▒▒  ▒▒    ▒▒  ▒▒      ',
            ' ▓▓  ▓▓      ▓▓     ▓▓▓▓▓▓▓   ▓▓    ▓▓   ▓▓▓▓▓▓ ',
            '  ████       ██     ██    ██  ██    ██        ██',
            '   ██     ████████  ███████    ██████    ██████ ',
        ].map(line => {
            const chars = Array.from(line);
            const lastIdx = Math.max(1, chars.length - 1);
            return chars.map((ch, col) => {
                if(ch === ' ') {
                    return ' ';
                }
                const t = col / lastIdx;
                const r = Math.round(0 * (1 - t) + 40 * t);
                const g = Math.round(180 * (1 - t) + 90 * t);
                return `${fgRgb(r, g, 255)}${ch}`;
            }).join('') + RESET;
        }),
    },
    {
        id: 'seasonal-shift',
        name: 'Seasonal Shift',
        accent: [52, 211, 153],
        tagline: 'A Watercolor First-Person Puzzle Game Driven by the Four Seasons.',
        description:
            'Explore a painterly botanical valley in the South Downs and shift between Spring, Summer, Autumn, and Winter—and across the time of day—to reshape the world around you. Freeze ponds into walkable ice, clear seasonal paths, redirect sunlight and shadows, and unlock puzzles across a multi-chapter campaign.',
        highlights: [
            'Shift seasons & time of day to freeze water, open paths, lure wildlife & angle sunlight',
            'Painterly watercolor world with dynamic weather, seasonal flora & ambient nature audio',
            'Powered by AAEngine, a custom zero-dependency C++20 & Metal 3D engine built from scratch',
        ],
        website: null,
        github: null,
        banner: [
            `${BOLD} ${fgRgb(231,120,180)}*  ${fgRgb(194,139,174)}╔${fgRgb(181,146,173)}═${fgRgb(169,152,171)}╗${fgRgb(156,158,169)}╔${fgRgb(144,165,167)}═${fgRgb(131,171,165)}╗${fgRgb(119,177,163)}╔${fgRgb(106,184,161)}═${fgRgb(94,190,159)}╗${fgRgb(81,196,157)}╔${fgRgb(69,203,156)}═${fgRgb(56,209,154)}╗${fgRgb(60,209,147)}╔${fgRgb(73,205,138)}═${fgRgb(86,202,128)}╗${fgRgb(98,198,119)}╔${fgRgb(111,195,110)}╗${fgRgb(123,191,101)}╔${fgRgb(136,188,91)}╔${fgRgb(149,185,82)}═${fgRgb(161,181,73)}╗${fgRgb(174,178,63)}╦   ${fgRgb(224,164,26)}╔${fgRgb(237,160,17)}═${fgRgb(241,159,16)}╗${fgRgb(229,161,32)}╦ ${fgRgb(204,165,63)}╦${fgRgb(192,167,78)}╦${fgRgb(179,169,93)}╔${fgRgb(167,171,109)}═${fgRgb(155,173,124)}╗${fgRgb(142,175,140)}╔${fgRgb(130,177,155)}╦${fgRgb(118,179,171)}╗   ${fgRgb(68,187,233)}. ${RESET}`,
            `${BOLD}${fgRgb(244,114,182)}~   ${fgRgb(194,139,174)}╚${fgRgb(181,146,173)}═${fgRgb(169,152,171)}╗${fgRgb(156,158,169)}║${fgRgb(144,165,167)}╣ ${fgRgb(119,177,163)}╠${fgRgb(106,184,161)}═${fgRgb(94,190,159)}╣${fgRgb(81,196,157)}╚${fgRgb(69,203,156)}═${fgRgb(56,209,154)}╗${fgRgb(60,209,147)}║ ${fgRgb(86,202,128)}║${fgRgb(98,198,119)}║${fgRgb(111,195,110)}║${fgRgb(123,191,101)}║${fgRgb(136,188,91)}╠${fgRgb(149,185,82)}═${fgRgb(161,181,73)}╣${fgRgb(174,178,63)}║   ${fgRgb(224,164,26)}╚${fgRgb(237,160,17)}═${fgRgb(241,159,16)}╗${fgRgb(229,161,32)}╠${fgRgb(216,163,47)}═${fgRgb(204,165,63)}╣${fgRgb(192,167,78)}║${fgRgb(179,169,93)}╠${fgRgb(167,171,109)}╣  ${fgRgb(130,177,155)}║  ${fgRgb(93,183,202)}*  ${RESET}`,
            `${BOLD}  ${fgRgb(219,127,178)}. ${fgRgb(194,139,174)}╚${fgRgb(181,146,173)}═${fgRgb(169,152,171)}╝${fgRgb(156,158,169)}╚${fgRgb(144,165,167)}═${fgRgb(131,171,165)}╝${fgRgb(119,177,163)}╩ ${fgRgb(94,190,159)}╩${fgRgb(81,196,157)}╚${fgRgb(69,203,156)}═${fgRgb(56,209,154)}╝${fgRgb(60,209,147)}╚${fgRgb(73,205,138)}═${fgRgb(86,202,128)}╝${fgRgb(98,198,119)}╝${fgRgb(111,195,110)}╚${fgRgb(123,191,101)}╝${fgRgb(136,188,91)}╩ ${fgRgb(161,181,73)}╩${fgRgb(174,178,63)}╩${fgRgb(186,174,54)}═${fgRgb(199,171,45)}╝ ${fgRgb(224,164,26)}╚${fgRgb(237,160,17)}═${fgRgb(241,159,16)}╝${fgRgb(229,161,32)}╩ ${fgRgb(204,165,63)}╩${fgRgb(192,167,78)}╩${fgRgb(179,169,93)}╚   ${fgRgb(130,177,155)}╩   ${fgRgb(81,185,217)}~ ${RESET}`,
        ],
    },
    {
        id: 'mapk',
        name: 'mAPK',
        accent: [164, 224, 68],
        tagline: 'Run Android Apps Natively on Apple Silicon Macs.',
        description:
            'Double-click any Android APK to install and run it as a native macOS app—no emulator or virtual machine required. mAPK translates Android apps to run directly on Apple Silicon and bridges them into macOS windows, notifications, permissions, and media libraries.',
        highlights: [
            'Double-click any .apk in Finder to install it as a native macOS .app',
            'On-the-fly Android-to-macOS code and UI translation—no emulator or VM',
            'Native macOS integration for Apple Music, Photos, Notifications, WebViews & permissions',
        ],
        website: null,
        github: 'https://github.com/eliotstocker/mapk',
        banner: [
            '\\  ▄▀/            ▄███▄  ████▄  █  ▄▀',
            '▄████▄   ▄██▄██▄  █   █  █   █  ███  ',
            '█▀██▀█   █  █  █  █████  ████▀  █ ▀█▄',
            '▀▀▀▀▀▀   ▀  ▀  ▀  ▀   ▀  ▀      ▀   ▀',
        ].map((line, rowIdx) => {
            const chars = Array.from(line);
            const wordStart = 9;
            const wordSpan = Math.max(1, chars.length - 1 - wordStart);
            return BOLD + chars.map((ch, col) => {
                if(ch === ' ') {
                    return ' ';
                }
                if(col < 6) {
                    if(rowIdx === 0 && (col === 3 || col === 4)) {
                        return `${fgRgb(206, 246, 120)}${ch}`;
                    }
                    return `${fgRgb(164, 224, 68)}${ch}`;
                }
                const t = Math.max(0, (col - wordStart) / wordSpan);
                const r = Math.round(164 * (1 - t) + 186 * t);
                const g = Math.round(224 * (1 - t) + 230 * t);
                const b = Math.round(68 * (1 - t) + 253 * t);
                return `${fgRgb(r, g, b)}${ch}`;
            }).join('') + RESET;
        }),
    },
];

/**
 * Interactive tabbed project showcase for brsh.
 *
 * Usage:
 *   projects          (interactive tabbed TUI)
 *   projects --list   (non-interactive summary list)
 *
 * Keys:
 *   Left / Right / Tab  — switch project tab
 *   1 - 9               — jump directly to a project
 *   Up / Down / PgUp/Dn — scroll project details
 *   o / Enter           — open GitHub repo in browser
 *   q / Esc / ^X        — exit
 */
class Projects extends Shell.InteractiveCommand {
    static get name() { return 'projects'; }

    run() {
        // Non-interactive flat fallback when requested
        if (this.arguments.includes('--list') || this.arguments.includes('-l')) {
            const lines = [''];
            PROJECTS.forEach((p, idx) => {
                const [r, g, b] = p.accent;
                lines.push(`${BOLD}${fgRgb(r, g, b)}${idx + 1}. ${p.name}${RESET} — ${p.tagline}`);
                lines.push(`   ${p.description}`);
                const links = [];
                if (p.website) links.push(`Website: ${oscLink(p.website, p.website)}`);
                if (p.github) links.push(`GitHub: ${oscLink(p.github, p.github)}`);
                lines.push(`   ${links.length ? links.join('  |  ') : `${DIM}Not yet public${RESET}`}`);
                lines.push('');
            });
            this.stdOut = lines.join('\n');
            this.exitCode = 0;
            return Promise.resolve();
        }

        this._activeTab = 0;
        this._scrollRow = 0;
        this._status = '';
        this._tabRanges = [];
        this._linkRows = {};
        this._footerRow = 0;
        this._footerActions = [];

        this.stdOut = MOUSE_ON;
        this.flush();
        this._render();

        return new Promise((resolve) => {
            this._resolve = resolve;
        });
    }

    onResize(cols, rows) {
        this._render(cols, rows);
    }

    onInput(key) {
        const mouseMatch = SGR_MOUSE_RE.exec(key);
        if(mouseMatch) {
            this._handleMouse(Number(mouseMatch[1]), Number(mouseMatch[2]), Number(mouseMatch[3]), mouseMatch[4]);
            return;
        }

        this._status = '';

        if (key === 'q' || key === 'Q' || key === 'Escape' || key === '^X' || key === '^C') {
            this._doExit();
            return;
        }

        if (key === 'ArrowLeft' || key === 'h') {
            this._activeTab = (this._activeTab - 1 + PROJECTS.length) % PROJECTS.length;
            this._scrollRow = 0;
        } else if (key === 'ArrowRight' || key === 'l' || key === 'Tab') {
            this._activeTab = (this._activeTab + 1) % PROJECTS.length;
            this._scrollRow = 0;
        } else if (key >= '1' && key <= String(PROJECTS.length)) {
            this._activeTab = Number(key) - 1;
            this._scrollRow = 0;
        } else if (key === 'ArrowUp' || key === 'k') {
            this._scrollRow = Math.max(0, this._scrollRow - 1);
        } else if (key === 'ArrowDown' || key === 'j') {
            this._scrollRow++;
        } else if (key === 'PageUp') {
            const page = Math.max(1, (this.terminalSize.rows || 24) - 8);
            this._scrollRow = Math.max(0, this._scrollRow - page);
        } else if (key === 'PageDown') {
            const page = Math.max(1, (this.terminalSize.rows || 24) - 8);
            this._scrollRow += page;
        } else if (key === 'o' || key === 'O' || key === 'Enter') {
            this._openActiveProject();
        }

        this._render();
    }

    _openActiveProject() {
        const proj = PROJECTS[this._activeTab];
        const target = proj.website || proj.github;
        if(!target) {
            this._status = 'Not yet public — no links available';
            return;
        }
        if(typeof window !== 'undefined' && typeof window.open === 'function') {
            window.open(target, '_blank', 'noopener,noreferrer');
            this._status = `Opened ${target}`;
        }
    }

    _handleMouse(btn, col, row, action) {
        if(btn === 64 && action === 'M') {
            this._scrollRow = Math.max(0, this._scrollRow - 2);
            this._render();
            return;
        }
        if(btn === 65 && action === 'M') {
            this._scrollRow += 2;
            this._render();
            return;
        }
        if(btn !== 0 || action !== 'M') {
            return;
        }

        this._status = '';
        if(row === 2) {
            const hit = this._tabRanges.find(t => col >= t.startCol && col <= t.endCol);
            if(hit) {
                this._activeTab = hit.idx;
                this._scrollRow = 0;
                this._render();
            }
            return;
        }

        const linkUrl = this._linkRows[row];
        if(linkUrl && typeof window !== 'undefined' && typeof window.open === 'function') {
            window.open(linkUrl, '_blank', 'noopener,noreferrer');
            this._status = `Opened ${linkUrl}`;
            this._render();
            return;
        }

        if(row === this._footerRow) {
            const hit = this._footerActions.find(a => col >= a.startCol && col <= a.endCol);
            if(hit) {
                hit.action();
            }
        }
    }

    _doExit() {
        this.stdOut = MOUSE_OFF + CLEAR_SCREEN;
        this.flush();
        this.exitCode = 0;
        this._resolve();
    }

    _buildTabBar(cols) {
        const formatTabs = (useShort, sep) => PROJECTS.map((p, idx) => {
            const num = idx + 1;
            const [r, g, b] = p.accent;
            const label = useShort && p.name.length > 10 ? p.name.slice(0, 9) + '…' : p.name;
            if (idx === this._activeTab) {
                return `${bgRgb(r, g, b)}${fgRgb(10, 12, 18)}${BOLD} ${num}:${label} ${RESET}`;
            }
            return `${DIM} ${num}:${label} ${RESET}`;
        });

        let sep = ' ';
        let tabs = formatTabs(false, sep);
        let bar = ' ' + tabs.join(sep);
        // Compact fallback if terminal is too narrow for all full names
        if (visibleLength(bar) > cols) {
            sep = '';
            tabs = formatTabs(true, sep);
            bar = ' ' + tabs.join(sep);
        }

        // Narrow-screen pill switcher: ‹  1  2:MetaStackR  3  4  5  › (never clips tabs off-screen)
        if (visibleLength(bar) > cols) {
            const prevIdx = (this._activeTab - 1 + PROJECTS.length) % PROJECTS.length;
            const nextIdx = (this._activeTab + 1) % PROJECTS.length;
            const prevBtn = `${DIM} ‹ ${RESET}`;
            const nextBtn = `${DIM} › ${RESET}`;
            const pillTabs = PROJECTS.map((p, idx) => {
                const num = idx + 1;
                const [r, g, b] = p.accent;
                if(idx === this._activeTab) {
                    const maxLabel = Math.max(4, cols - (PROJECTS.length * 3 + 8));
                    const name = p.name.length > maxLabel ? p.name.slice(0, maxLabel - 1) + '…' : p.name;
                    return `${bgRgb(r, g, b)}${fgRgb(10, 12, 18)}${BOLD} ${num}:${name} ${RESET}`;
                }
                return `${DIM} ${num} ${RESET}`;
            });
            bar = ' ' + prevBtn + pillTabs.join('') + nextBtn;
            let col = 2;
            const ranges = [{ idx: prevIdx, startCol: col, endCol: col + visibleLength(prevBtn) - 1 }];
            col += visibleLength(prevBtn);
            pillTabs.forEach((tab, idx) => {
                const width = visibleLength(tab);
                ranges.push({ idx, startCol: col, endCol: col + width - 1 });
                col += width;
            });
            ranges.push({ idx: nextIdx, startCol: col, endCol: col + visibleLength(nextBtn) - 1 });
            this._tabRanges = ranges;
            return padAnsi(bar, cols);
        }

        // Record 1-based column ranges for mouse click hit-testing on row 2
        let col = 2;
        this._tabRanges = tabs.map((tab, idx) => {
            const width = visibleLength(tab);
            const range = { idx, startCol: col, endCol: col + width - 1 };
            col += width + sep.length;
            return range;
        });

        return padAnsi(bar, cols);
    }

    _buildDetailLines(proj, innerWidth) {
        const [r, g, b] = proj.accent;
        const accent = fgRgb(r, g, b);
        const lines = [''];

        // ASCII Banner
        for (const bannerLine of proj.banner) {
            lines.push(' ' + truncateAnsi(bannerLine, Math.max(10, innerWidth - 2)));
        }
        lines.push('');

        // Tagline
        for (const tLine of wrapText(proj.tagline, Math.max(10, innerWidth - 2))) {
            lines.push(` ${BOLD}${accent}${tLine}${RESET}`);
        }
        lines.push('');

        // Description
        for (const dLine of wrapText(proj.description, Math.max(10, innerWidth - 2))) {
            lines.push(` ${dLine}`);
        }
        lines.push('');

        // Highlights
        lines.push(` ${BOLD}Highlights${RESET}`);
        for (const item of proj.highlights) {
            const wrapped = wrapText(item, Math.max(10, innerWidth - 5));
            wrapped.forEach((wLine, i) => {
                const prefix = i === 0 ? ` ${accent}•${RESET} ` : '   ';
                lines.push(prefix + wLine);
            });
        }
        lines.push('');

        // Links
        this._detailLinks = {};
        lines.push(` ${BOLD}Links${RESET}`);
        const maxUrl = Math.max(8, innerWidth - 11);
        if (proj.website) {
            const urlText = proj.website.length > maxUrl ? proj.website.slice(0, maxUrl - 1) + '…' : proj.website;
            const linkText = oscLink(proj.website, `${BOLD}${UNDERLINE}${accent}${urlText}${RESET}`);
            this._detailLinks[lines.length] = proj.website;
            lines.push(`  Website: ${linkText}`);
        }
        if (proj.github) {
            const urlText = proj.github.length > maxUrl ? proj.github.slice(0, maxUrl - 1) + '…' : proj.github;
            const ghText = oscLink(proj.github, `${UNDERLINE}${fgRgb(0, 192, 255)}${urlText}${RESET}`);
            this._detailLinks[lines.length] = proj.github;
            lines.push(`  GitHub:  ${ghText}`);
        }
        if (!proj.website && !proj.github) {
            lines.push(`  ${DIM}Not yet public${RESET}`);
        }
        lines.push('');

        return lines;
    }

    _render(colsArg, rowsArg) {
        const size = this.terminalSize || { cols: 80, rows: 24 };
        const cols = Math.max(40, colsArg || size.cols || 80);
        const rows = Math.max(12, rowsArg || size.rows || 24);
        const proj = PROJECTS[this._activeTab];
        const [r, g, b] = proj.accent;
        const borderColor = fgRgb(r, g, b);

        const outputLines = [];

        // 1. Header bar
        const leftTitle = ` PROJECTS & OPEN SOURCE`;
        const rightCounter = `${this._activeTab + 1}/${PROJECTS.length} `;
        const spacerLen = Math.max(1, cols - leftTitle.length - rightCounter.length);
        const headerText = leftTitle + ' '.repeat(spacerLen) + rightCounter;
        outputLines.push(`${INVERT}${BOLD}${padAnsi(headerText, cols)}${RESET}`);

        // 2. Tab bar
        outputLines.push(this._buildTabBar(cols));

        // 3. Boxed details pane (takes remaining rows minus header, tabbar, top/bottom border, footer)
        const innerWidth = Math.max(20, cols - 2);
        const paneBodyRows = Math.max(4, rows - 5);
        const detailLines = this._buildDetailLines(proj, innerWidth);

        const maxScroll = Math.max(0, detailLines.length - paneBodyRows);
        this._scrollRow = Math.min(this._scrollRow, maxScroll);

        // Top border with project title
        const boxTitle = ` ${proj.name} `;
        const rightFill = Math.max(0, innerWidth - 1 - boxTitle.length);
        outputLines.push(
            `${borderColor}┌─${BOLD}${boxTitle}${RESET}${borderColor}${'─'.repeat(rightFill)}┐${RESET}`
        );

        // Pane body
        this._linkRows = {};
        for (let row = 0; row < paneBodyRows; row++) {
            const detailIdx = this._scrollRow + row;
            const content = detailLines[detailIdx] || '';
            if(this._detailLinks && this._detailLinks[detailIdx]) {
                this._linkRows[4 + row] = this._detailLinks[detailIdx];
            }
            outputLines.push(
                `${borderColor}│${RESET}${padAnsi(content, innerWidth)}${borderColor}│${RESET}`
            );
        }

        // Bottom border (with scroll hint if content overflows)
        const scrollHint =
            maxScroll > 0
                ? ` ${this._scrollRow + 1}-${Math.min(detailLines.length, this._scrollRow + paneBodyRows)}/${detailLines.length} `
                : '';
        const leftFill = Math.max(0, innerWidth - scrollHint.length);
        outputLines.push(
            `${borderColor}└${'─'.repeat(leftFill)}${DIM}${scrollHint}${RESET}${borderColor}┘${RESET}`
        );

        // 4. Footer help bar
        this._footerRow = rows;
        this._footerActions = [];
        let help;
        if(this._status) {
            help = ` ${this._status}`;
        } else {
            const prefix = ` ${BOLD}←/→${RESET}${INVERT} Tab  ${BOLD}1-${PROJECTS.length}${RESET}${INVERT} Jump  ${BOLD}↑/↓${RESET}${INVERT} Scroll  `;
            const hasLink = Boolean(proj.website || proj.github);
            const openLabel = `${BOLD}o${RESET}${INVERT} Open`;
            const exitLabel = `${BOLD}q/^X${RESET}${INVERT} Exit`;
            if(hasLink) {
                const openStart = visibleLength(prefix) + 1;
                const openEnd = openStart + visibleLength(openLabel) - 1;
                const exitStart = openEnd + 3;
                const exitEnd = exitStart + visibleLength(exitLabel) - 1;
                this._footerActions = [
                    { startCol: openStart, endCol: openEnd, action: () => { this._openActiveProject(); this._render(); } },
                    { startCol: exitStart, endCol: exitEnd, action: () => this._doExit() },
                ];
                help = `${prefix}${openLabel}  ${exitLabel}`;
            } else {
                const exitStart = visibleLength(prefix) + 1;
                const exitEnd = exitStart + visibleLength(exitLabel) - 1;
                this._footerActions = [
                    { startCol: exitStart, endCol: exitEnd, action: () => this._doExit() },
                ];
                help = `${prefix}${exitLabel}`;
            }
        }
        outputLines.push(`${INVERT}${padAnsi(help, cols)}${RESET}`);

        this.stdOut = CLEAR_SCREEN + outputLines.join('\n');
        this.flush();
    }
}

module.exports = Projects;
