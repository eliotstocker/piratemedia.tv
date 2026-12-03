const marked = require('marked');
const TerminalRenderer = require('marked-terminal');
const chalk = require('chalk');

// Force ANSI colours — chalk disables them when there is no TTY (e.g. browser)
chalk.level = 3;

function wrapAnsiLine(line, maxWidth) {
    const ansiRe = /\x1b\]8;;[^\x07]*\x07|\x1b\[[0-9;]*m/g;
    const visLen = (s) => s.replace(ansiRe, '').length;
    if (visLen(line) <= maxWidth) return [line];

    const indentMatch = line.match(/^(\s*(?:[-*+]|\d+\.)\s+|\s+)/);
    const contIndent = indentMatch ? ' '.repeat(Math.min(indentMatch[1].length, Math.floor(maxWidth / 3))) : '';

    // Tokenize into escape sequences, spaces, and words so escapes are never split or counted
    const tokens = [];
    let last = 0;
    for (const m of line.matchAll(ansiRe)) {
        if (m.index > last) tokens.push(...line.slice(last, m.index).match(/\S+|\s+/g) || []);
        tokens.push(m[0]);
        last = m.index + m[0].length;
    }
    if (last < line.length) tokens.push(...line.slice(last).match(/\S+|\s+/g) || []);

    const out = [];
    let cur = '';
    let curVis = 0;
    for (const tok of tokens) {
        if (ansiRe.test(tok)) {
            ansiRe.lastIndex = 0;
            cur += tok;
            continue;
        }
        ansiRe.lastIndex = 0;
        if (/^\s+$/.test(tok)) {
            if (curVis + tok.length <= maxWidth) {
                cur += tok;
                curVis += tok.length;
            }
            continue;
        }
        if (curVis > 0 && curVis + tok.length > maxWidth) {
            out.push(cur);
            cur = contIndent + tok;
            curVis = contIndent.length + tok.length;
        } else {
            cur += tok;
            curVis += tok.length;
        }
    }
    if (cur) out.push(cur);
    return out.length ? out : [line];
}

class MD extends Shell.Command {
    get requiresFilesystem() {
        return true;
    }

    run() {
        if(this.arguments.length !== 1) {
            return Promise.reject('md command requires a single argument');
        }

        const file = this.fs.getFileByPath(this.arguments[0]);

        if(!file) {
            return Promise.reject(`${this.arguments[0]}: No such file or directory`);
        }

        if(file.constructor === Object) {
            return Promise.reject(`${this.arguments[0]}: Is a directory`);
        }

        const cols = parseInt(this.context.getVar('COLUMNS'), 10) || 80;
        const renderer = new TerminalRenderer({ width: Math.max(20, cols - 6), reflowText: true });
        const images = [];

        renderer.link = function(href, title, text) {
            const label = text || href;
            if (!href) return label;
            return `\x1b]8;;${href}\x07${chalk.hex('#00c0ff').underline(label)}\x1b]8;;\x07`;
        };

        renderer.image = function(href, title, text) {
            const token = `@@MD_IMAGE_${images.length}@@`;
            images.push({ token, href, text: text || title || '' });
            return token;
        };

        marked.setOptions({ renderer });

        const content = file.replace(/<\/?pb\b[^>]*\/?>/gi, '');

        let output;
        try {
            output = marked(content);
        } catch(e) {
            return Promise.reject('cant parse markdown, is this a valid markdown file?');
        }

        const maxW = Math.max(20, cols - 2);
        const wrapOutput = (text) => text.split('\n').flatMap(l => wrapAnsiLine(l, maxW)).join('\n');

        if (images.length === 0) {
            return Promise.resolve(wrapOutput(output));
        }

        const imgWidth = Math.min(cols, 24);
        const canRunCommand = this.context && typeof this.context.runCommand === 'function';

        return Promise.all(images.map(async (img) => {
            if (canRunCommand) {
                try {
                    const res = await this.context.runCommand('imageviewer', [img.href, String(imgWidth)]);
                    if (res && res.exitCode === 0 && res.stdout) {
                        return { token: img.token, rendered: res.stdout, ok: true };
                    }
                } catch (e) {}
            }
            const fallback = img.text || 'image';
            const label = img.href
                ? `\x1b]8;;${img.href}\x07${chalk.dim(`[${fallback}]`)}\x1b]8;;\x07`
                : chalk.dim(`[${fallback}]`);
            return { token: img.token, rendered: label, ok: false };
        })).then((results) => {
            for (const { token, rendered, ok } of results) {
                if (!ok) {
                    output = output.replace(token, rendered);
                    continue;
                }
                const lines = output.split('\n');
                output = lines.map((line) => {
                    if (!line.includes(token)) return line;
                    const idx = line.indexOf(token);
                    const before = line.slice(0, idx);
                    const after = line.slice(idx + token.length).trimStart();
                    // Reapply leading ANSI style (e.g. heading colour/bold/underline) to text placed beside the image
                    const ansiPrefix = (before.match(/^(?:\x1b\[[0-9;]*m)+/) || [''])[0];
                    const beforeText = before.slice(ansiPrefix.length).replace(/^#+\s*/, '').trim();
                    const titleText = [beforeText, after].filter(Boolean).join(' ');
                    if (!titleText) return `\n${rendered}\n`;
                    const imgLines = rendered.split('\n');
                    imgLines[imgLines.length - 1] += ` ${ansiPrefix}${titleText}`;
                    return imgLines.join('\n');
                }).join('\n');
            }
            return wrapOutput(output);
        });
    }
}

module.exports = MD;