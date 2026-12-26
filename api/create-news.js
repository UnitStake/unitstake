// Creates one news article, the same way Admin > News does. It can only create:
// there is no update or delete here, and a repeated request returns the first article.
import { Buffer } from 'node:buffer';
import { createHash, timingSafeEqual } from 'node:crypto';
import process from 'node:process';
import { Client, Query, Storage, TablesDB } from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';

const ENDPOINT = 'https://fra.cloud.appwrite.io/v1';
const SITE = 'https://unitstake.com';
// Vercel accepts 4.5 MB per request, base64 adds a third
const MAX_COVER_BYTES = 3_000_000;
const MIN_TOKEN_LENGTH = 32;
const FIELDS = [
    'requestId',
    'title',
    'description',
    'author',
    'minRead',
    'category',
    'publicationDate',
    'trendingTopics',
    'contentBlocks',
    'coverBase64',
    'isPublished',
    'isPopular',
];

class BadRequest extends Error {}

const need = (ok, message) => {
    if (!ok) throw new BadRequest(message);
};

// Same as generateSlug in src/utils/helpers.jsx (Node cannot import .jsx); the test compares them
export const generateSlug = (text) =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^\p{L}0-9\s-]/gu, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');

const sha256 = (value) => createHash('sha256').update(value).digest();

const isText = (value, max, min = 0) =>
    typeof value === 'string' &&
    value.length <= max &&
    value.trim().length >= min;

const readConfig = (env) => {
    const config = {
        token: env.NEWS_API_TOKEN,
        key: env.NEWS_APPWRITE_API_KEY,
        project: env.VITE_APPWRITE_PROJECT_ID,
        databaseId: env.VITE_APPWRITE_DATABASE_ID,
        newsId: env.VITE_APPWRITE_TABLE_ID_NEWS,
        categoriesId: env.VITE_APPWRITE_TABLE_ID_CATEGORIES,
        bucketId: env.VITE_APPWRITE_BUCKET_ID,
    };
    // Preview builds may share the live database, so they never write
    const isPreview = env.VERCEL_ENV && env.VERCEL_ENV !== 'production';
    const isReady =
        Object.values(config).every(Boolean) &&
        config.token.length >= MIN_TOKEN_LENGTH;
    return isReady && !isPreview ? config : null;
};

const hasToken = (req, token) => {
    const [, sent] = /^Bearer (\S+)$/.exec(req.headers.authorization || '') || [];
    return Boolean(sent) && timingSafeEqual(sha256(sent), sha256(token));
};

const parseCover = (base64) => {
    need(typeof base64 === 'string' && base64, 'coverBase64 is required');
    need(
        base64.length <= Math.ceil(MAX_COVER_BYTES / 3) * 4,
        'cover is larger than 3 MB',
    );
    need(
        base64.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(base64),
        'coverBase64 is not valid base64',
    );
    const bytes = Buffer.from(base64, 'base64');
    // The type comes from the file itself, not from what the caller says
    const head = bytes.toString('latin1', 0, 12);
    const extension = head.startsWith('\xff\xd8\xff')
        ? 'jpg'
        : head.startsWith('\x89PNG\r\n\x1a\n')
          ? 'png'
          : /^RIFF[\s\S]{4}WEBP$/.test(head)
            ? 'webp'
            : null;
    need(extension, 'cover must be a JPEG, PNG or WebP image');
    return { bytes, extension };
};

const parseBlock = (block) => {
    if (block?.type === 'link') {
        need(
            isText(block.label, 300, 1) &&
                isText(block.url, 2000) &&
                /^https?:\/\/[^\s]+$/.test(block.url),
            'link block needs label and an http(s) url',
        );
        return JSON.stringify({
            type: 'link',
            label: block.label,
            url: block.url,
        });
    }
    need(
        ['heading', 'text'].includes(block?.type) &&
            isText(block.value, 10_000, 1),
        'content block must be heading, text or link and not empty',
    );
    return JSON.stringify({ type: block.type, value: block.value });
};

const parseArticle = (body) => {
    need(
        body && typeof body === 'object' && !Array.isArray(body),
        'JSON body is required',
    );
    const extra = Object.keys(body).filter((key) => !FIELDS.includes(key));
    need(extra.length === 0, 'unknown field');

    const {
        requestId,
        title,
        description = '',
        author = '',
        minRead = '',
        category,
        publicationDate,
        trendingTopics = [],
        contentBlocks,
        coverBase64,
        isPublished = false,
        isPopular = false,
    } = body;

    need(
        typeof requestId === 'string' &&
            /^[A-Za-z0-9][A-Za-z0-9._-]{2,99}$/.test(requestId),
        'requestId is required: 3-100 letters, digits, dot, dash, underscore',
    );
    need(isText(title, 250, 1), 'title is required, up to 250 characters');
    const slug = generateSlug(title);
    need(/[\p{L}0-9]/u.test(slug), 'title has no letters or digits');
    need(isText(description, 1000), 'description is up to 1000 characters');
    need(isText(author, 100), 'author is up to 100 characters');
    need(
        /^\d{0,3}$/.test(String(minRead)),
        'minRead is a number of minutes',
    );
    const date = new Date(`${publicationDate}T00:00:00Z`);
    need(
        /^\d{4}-\d{2}-\d{2}$/.test(publicationDate) &&
            !Number.isNaN(date.getTime()) &&
            date.toISOString().startsWith(publicationDate),
        'publicationDate must be YYYY-MM-DD',
    );
    need(
        typeof isPublished === 'boolean' && typeof isPopular === 'boolean',
        'isPublished and isPopular are true or false',
    );
    need(
        Array.isArray(trendingTopics) &&
            new Set(trendingTopics).size === trendingTopics.length,
        'trendingTopics is a list without repeats',
    );
    need(
        Array.isArray(contentBlocks) &&
            contentBlocks.length > 0 &&
            contentBlocks.length <= 100,
        'contentBlocks needs 1-100 blocks',
    );

    return {
        requestId,
        cover: parseCover(coverBase64),
        data: {
            title,
            description,
            author,
            min_read: String(minRead),
            category,
            publication_date: publicationDate,
            content_blocks: contentBlocks.map(parseBlock),
            is_published: isPublished,
            is_popular: isPopular,
            trending_topics: trendingTopics,
            slug,
        },
    };
};

const answer = (row, created) => ({
    created,
    id: row.$id,
    url: `${SITE}/insights/${row.slug}`,
    isPublished: row.is_published,
});

const createNews = async (config, { requestId, cover, data }) => {
    const client = new Client()
        .setEndpoint(ENDPOINT)
        .setProject(config.project)
        .setKey(config.key);
    const tablesDB = new TablesDB(client);
    const news = { databaseId: config.databaseId, tableId: config.newsId };
    // The row id comes from requestId, so the database itself refuses a second row
    const rowId = `n${sha256(requestId).toString('hex').slice(0, 35)}`;

    const findSame = async () => {
        const { rows } = await tablesDB.listRows({
            ...news,
            queries: [Query.equal('$id', rowId), Query.limit(1)],
        });
        return rows[0];
    };

    const same = await findSame();
    if (same) return { status: 200, body: answer(same, false) };

    // shortcut: two different requestIds with one title at the same moment both pass; add a unique index on slug if that happens
    const { rows: withSlug } = await tablesDB.listRows({
        ...news,
        queries: [Query.equal('slug', data.slug), Query.limit(1)],
    });
    if (withSlug[0]) {
        return {
            status: 409,
            body: {
                error: 'an article with this title already exists',
                ...answer(withSlug[0], false),
            },
        };
    }

    const { rows: lists } = await tablesDB.listRows({
        databaseId: config.databaseId,
        tableId: config.categoriesId,
        queries: [Query.limit(1)],
    });
    need(
        lists[0]?.news_categories?.includes(data.category),
        'category is not in the admin list',
    );
    need(
        data.trending_topics.every((topic) =>
            lists[0].trending_topics?.includes(topic),
        ),
        'trending topic is not in the admin list',
    );

    // A row made with a server key belongs to nobody. Give it the owner of the
    // latest article, otherwise the admin may be unable to edit or delete it.
    const { rows: latest } = await tablesDB.listRows({
        ...news,
        queries: [Query.orderDesc('$createdAt'), Query.limit(1)],
    });
    const permissions = (latest[0]?.$permissions || []).filter((permission) =>
        /^(read|update|delete)\("user:[^"/]+"\)$/.test(permission),
    );

    const fileId = `n${sha256(Buffer.concat([Buffer.from(rowId), cover.bytes]))
        .toString('hex')
        .slice(0, 35)}`;
    try {
        await new Storage(client).createFile({
            bucketId: config.bucketId,
            fileId,
            file: InputFile.fromBuffer(
                cover.bytes,
                `${rowId}.${cover.extension}`,
            ),
            permissions,
        });
    } catch (error) {
        // 409: this very cover is left from an attempt that broke off
        if (error.code !== 409) throw error;
    }

    try {
        const row = await tablesDB.createRow({
            ...news,
            rowId,
            data: {
                ...data,
                image_url: `${ENDPOINT}/storage/buckets/${config.bucketId}/files/${fileId}/view?project=${config.project}`,
            },
            permissions,
        });
        return { status: 201, body: answer(row, true) };
    } catch (error) {
        // 409: the same request came twice at once and the other one won
        const row = error.code === 409 && (await findSame());
        if (!row) throw error;
        return { status: 200, body: answer(row, false) };
    }
};

export default async function handler(req, res) {
    res.setHeader('Cache-Control', 'no-store');

    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'method not allowed' });
    }
    const config = readConfig(process.env);
    if (!config) return res.status(503).json({ error: 'not configured' });
    if (!hasToken(req, config.token)) {
        return res.status(401).json({ error: 'unauthorized' });
    }

    try {
        let body;
        try {
            body = req.body;
        } catch {
            throw new BadRequest('JSON body is required');
        }
        const { status, body: result } = await createNews(
            config,
            parseArticle(body),
        );
        return res.status(status).json(result);
    } catch (error) {
        if (error instanceof BadRequest) {
            return res.status(400).json({ error: error.message });
        }
        // Only the code and type: the message may carry request details
        console.error('create-news failed:', error?.code, error?.type);
        return res.status(502).json({ error: 'could not save the article' });
    }
}
