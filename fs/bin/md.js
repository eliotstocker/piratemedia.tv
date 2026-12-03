const marked = require('marked');
const TerminalRenderer = require('marked-terminal');
const chalk = require('chalk');

// Force ANSI colours — chalk disables them when there is no TTY (e.g. browser)
chalk.level = 3;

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

        if (images.length === 0) {
            return Promise.resolve(output);
        }

        const imgWidth = Math.min(cols, 24);
        const canRunCommand = this.context && typeof this.context.runCommand === 'function';

        return Promise.all(images.map(async (img) => {
            if (canRunCommand) {
                try {
                    const res = await this.context.runCommand('imageviewer', [img.href, String(imgWidth)]);
                    if (res && res.exitCode === 0 && res.stdout) {
                        return { token: img.token, rendered: `\n${res.stdout}\n` };
                    }
                } catch (e) {}
            }
            const fallback = img.text || 'image';
            const label = img.href
                ? `\x1b]8;;${img.href}\x07${chalk.dim(`[${fallback}]`)}\x1b]8;;\x07`
                : chalk.dim(`[${fallback}]`);
            return { token: img.token, rendered: label };
        })).then((results) => {
            for (const { token, rendered } of results) {
                output = output.replace(token, rendered);
            }
            return output;
        });
    }
}

module.exports = MD;