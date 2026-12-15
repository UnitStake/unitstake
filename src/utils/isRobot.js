// Is the page opened by a robot rather than a person?
// Used to keep secret ?preview links away from robots: the Hado SEO prerenderer
// (it stores copies of pages for search engines), search engines and the link
// previewers of messengers and social networks.
//
// Hado SEO renders pages in headless Chrome with this User-Agent (seen in the
// Vercel request logs, Dec 2026):
// "... Chrome/120.0.0.0 Safari/537.36 HadoBot/1.0 (+http://hadoseo.com)"

const ROBOT_UA = new RegExp(
    [
        'HadoBot',
        'hadoseo',
        'HeadlessChrome',
        'PhantomJS',
        'Prerender',
        'Lighthouse',
        'Googlebot',
        'Google-InspectionTool',
        'GoogleOther',
        'Mediapartners-Google',
        'AdsBot-Google',
        'APIs-Google',
        'Storebot-Google',
        'bingbot',
        'BingPreview',
        'msnbot',
        'Slurp',
        'DuckDuckBot',
        'Baiduspider',
        'YandexBot',
        'Applebot',
        'TelegramBot',
        'LinkedInBot',
        'facebookexternalhit',
        'facebookcatalog',
        'meta-externalagent',
        'Twitterbot',
        'Slackbot',
        'Slack-ImgProxy',
        'Discordbot',
        'WhatsApp',
        'SkypeUriPreview',
        'redditbot',
        'Pinterestbot',
        'vkShare',
        'Embedly',
        'Iframely',
        'GPTBot',
        'ChatGPT-User',
        'OAI-SearchBot',
        'ClaudeBot',
        'Claude-User',
        'anthropic-ai',
        'PerplexityBot',
        'Perplexity-User',
        'CCBot',
        'Bytespider',
        'Amazonbot',
        // Generic signs most other robots have in their User-Agent: "SomeBot/1.0",
        // "somebot;" or a contact address "+http://...". People's browsers,
        // including in-app browsers of Telegram, LinkedIn, Facebook or Instagram,
        // have none of them.
        'bot[/;]',
        '\\+https?://',
        'crawler',
        'spider',
        'scraper',
    ].join('|'),
    'i',
);

export const isRobot = () => {
    if (typeof navigator === 'undefined') return true;
    if (navigator.webdriver) return true;
    return ROBOT_UA.test(navigator.userAgent || '');
};
