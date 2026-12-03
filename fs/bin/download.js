'use strict';

class Download extends Shell.Command {
    get requiresFilesystem() {
        return false;
    }

    run() {
        const url = this.arguments[0];
        const filename = this.arguments[1] || '';
        if (!url) {
            return Promise.reject('Usage: download <url> [filename]');
        }

        if (typeof document !== 'undefined') {
            const a = document.createElement('a');
            a.href = url;
            if (filename) {
                a.download = filename;
            }
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }

        return Promise.resolve();
    }
}

module.exports = Download;
