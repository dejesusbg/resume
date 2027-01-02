import { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { execFileSync } from 'node:child_process';

// The footer says when this was. Every push builds the site again, so it's always the last one.
const getLastPush = () => {
    try {
        return execFileSync('git', ['log', '-1', '--format=%cI'], { encoding: 'utf8' }).trim();
    } catch {
        return new Date().toISOString();
    }
};

const nextConfig: NextConfig = {
    poweredByHeader: false,
    env: { LAST_PUSH: getLastPush() },
    // The form was a page of its own before
    redirects: async () => [{ source: '/contact', destination: '/#contact', permanent: true }],
    // The editor's API lives in a .dev.ts file, so it only exists while developing
    pageExtensions: process.env.NODE_ENV === 'development' ? ['dev.ts', 'tsx', 'ts'] : ['tsx', 'ts'],
};

const withNextIntl = createNextIntlPlugin('./i18n/request.ts');
export default withNextIntl(nextConfig);
