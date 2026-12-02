'use strict';

const SGR_MOUSE_RE = /^\x1b\[<(\d+);(\d+);(\d+)([Mm])$/;

class ReadKey extends Shell.Command {
    get requiresFilesystem() {
        return false;
    }

    get captureInput() {
        return true;
    }

    run() {
        return new Promise((resolve) => {
            this._resolve = resolve;
        });
    }

    onInput(key) {
        if (!this._resolve) return;

        const m = SGR_MOUSE_RE.exec(key);
        if (m) {
            const btn = parseInt(m[1], 10);
            const col = parseInt(m[2], 10);
            const row = parseInt(m[3], 10);
            const kind = m[4];
            if (kind === 'm') return;
            const res = this._resolve;
            this._resolve = null;
            res(`MOUSE:${btn}:${col}:${row}`);
            return;
        }

        const res = this._resolve;
        this._resolve = null;
        res(key === ' ' ? 'Space' : key);
    }
}

module.exports = ReadKey;
