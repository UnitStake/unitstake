// node --test tests/create-news.test.js
// Talks to a fake Appwrite on this computer. The live database is never touched.
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import process from 'node:process';
import { after, before, beforeEach, test } from 'node:test';
import { Client } from 'node-appwrite';
import handler, { generateSlug } from '../api/create-news.js';

const TOKEN = 'test-token-0123456789-0123456789-abc';
const OWNER = ['read("user:u1")', 'update("user:u1")', 'delete("user:u1")'];
const ENV = {
    VERCEL_ENV: 'production',
    NEWS_API_TOKEN: TOKEN,
    NEWS_APPWRITE_API_KEY: 'test-key',
    VITE_APPWRITE_PROJECT_ID: 'project',
    VITE_APPWRITE_DATABASE_ID: 'db',
    VITE_APPWRITE_TABLE_ID_NEWS: 'news',
    VITE_APPWRITE_TABLE_ID_CATEGORIES: 'categories',
    VITE_APPWRITE_BUCKET_ID: 'bucket',
};
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(200, 7)]);
const article = (extra = {}) => ({
    requestId: 'stake-vara',
    title: 'Dubai’s $4B Plan: What It Means for 7.5% Yields',
    description: 'One sentence.',
    minRead: 3,
    category: 'News & Market',
    publicationDate: '2026-12-28',
    trendingTopics: ['Regulation'],
    contentBlocks: [
        { type: 'text', value: 'Intro.' },
        { type: 'heading', value: 'Details' },
        { type: 'link', label: 'Report', url: 'https://example.com/r' },
    ],
    coverBase64: JPEG.toString('base64'),
    ...extra,
});

let server, rows, files, calls, failRow, hideRowOnce;
const realSetEndpoint = Client.prototype.setEndpoint;

before(async () => {
    server = createServer(async (req, res) => {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const raw = Buffer.concat(chunks);
        const url = new URL(req.url, 'http://x');
        calls.push(`${req.method} ${url.pathname}`);
        const send = (status, body) => {
            res.writeHead(status, { 'content-type': 'application/json' });
            res.end(JSON.stringify(body));
        };
        const fail = (code) => send(code, { message: `secret detail`, code, type: 'x' });
        if (req.headers['x-appwrite-key'] !== 'test-key') return fail(401);
        if (url.pathname.endsWith('/files')) {
            const id = /name="fileId"\r\n\r\n([^\r]+)/.exec(raw.toString('latin1'))[1];
            if (files[id]) return fail(409);
            files[id] = raw;
            return send(201, { $id: id });
        }
        if (url.pathname.includes('/categories/')) {
            return send(200, {
                total: 1,
                rows: [{ news_categories: ['News & Market'], trending_topics: ['Regulation'] }],
            });
        }
        if (req.method === 'POST') {
            const { rowId, data, permissions } = JSON.parse(raw);
            if (failRow) return fail(500);
            if (rows.some((row) => row.$id === rowId)) return fail(409);
            rows.push({ $id: rowId, $permissions: permissions, ...data });
            return send(201, rows.at(-1));
        }
        const queries = [...url.searchParams]
            .filter(([key]) => key.startsWith('queries'))
            .map(([, value]) => JSON.parse(value));
        const equal = queries.find((query) => query.method === 'equal');
        let found = [...rows].reverse();
        if (equal) found = found.filter((row) => equal.values.includes(row[equal.attribute]));
        if (hideRowOnce && equal?.attribute === '$id') {
            hideRowOnce = false;
            found = [];
        }
        return send(200, { total: found.length, rows: found.slice(0, 1) });
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    Client.prototype.setEndpoint = function () {
        return realSetEndpoint.call(this, `http://127.0.0.1:${server.address().port}/v1`);
    };
});

after(() => {
    Client.prototype.setEndpoint = realSetEndpoint;
    server.close();
});

beforeEach(() => {
    rows = [{ $id: 'old', slug: 'old-article', is_published: true, $permissions: [...OWNER, 'read("any")'] }];
    files = {};
    calls = [];
    failRow = hideRowOnce = false;
    Object.assign(process.env, ENV);
});

const call = async (body, { token = TOKEN, method = 'POST' } = {}) => {
    const res = {
        headers: {},
        setHeader(key, value) {
            this.headers[key] = value;
        },
        status(code) {
            this.code = code;
            return this;
        },
        json(value) {
            this.body = value;
            return this;
        },
    };
    const headers = token ? { authorization: `Bearer ${token}` } : {};
    await handler({ method, headers, body }, res);
    return res;
};

test('a hidden draft by default, saved the way the admin saves it', async () => {
    const res = await call(article());
    assert.equal(res.code, 201);
    const [, row] = rows;
    const slug = 'dubais-4b-plan-what-it-means-for-75-yields';
    assert.deepEqual(res.body, {
        created: true,
        id: row.$id,
        url: `https://unitstake.com/insights/${slug}`,
        isPublished: false,
    });
    const { $id, $permissions, image_url, ...data } = row;
    assert.match($id, /^[a-z][a-z0-9]{35}$/);
    assert.deepEqual($permissions, OWNER);
    const [fileId] = Object.keys(files);
    assert.equal(
        image_url,
        `https://fra.cloud.appwrite.io/v1/storage/buckets/bucket/files/${fileId}/view?project=project`,
    );
    assert.ok(files[fileId].includes(JPEG));
    assert.deepEqual(data, {
        title: article().title,
        description: 'One sentence.',
        author: '',
        min_read: '3',
        category: 'News & Market',
        publication_date: '2026-12-28',
        content_blocks: [
            '{"type":"text","value":"Intro."}',
            '{"type":"heading","value":"Details"}',
            '{"type":"link","label":"Report","url":"https://example.com/r"}',
        ],
        is_published: false,
        is_popular: false,
        trending_topics: ['Regulation'],
        slug,
    });
});

test('a repeated request returns the first article and changes nothing', async () => {
    await call(article({ isPublished: true }));
    const saved = structuredClone(rows);
    const again = await call(article({ isPublished: false, title: 'Another title' }));
    assert.equal(again.code, 200);
    assert.equal(again.body.created, false);
    assert.equal(again.body.isPublished, true);
    assert.deepEqual(rows, saved);
    assert.equal(Object.keys(files).length, 1);
});

test('two identical requests at the same moment give one article', async () => {
    await call(article());
    hideRowOnce = true; // the first lookup missed the row
    rows[1].slug = 'not-visible-yet';
    const res = await call(article());
    assert.equal(res.code, 200);
    assert.equal(res.body.created, false);
    assert.equal(rows.length, 2);
});

test('an article made by hand with the same title is not duplicated', async () => {
    rows.push({ $id: 'hand', slug: generateSlug(article().title), is_published: true, $permissions: OWNER });
    const res = await call(article());
    assert.equal(res.code, 409);
    assert.equal(res.body.isPublished, true);
    assert.equal(res.body.id, 'hand');
    assert.equal(rows.length, 2);
    assert.deepEqual(files, {});
});

test('retry after a broken attempt reuses the uploaded cover', async () => {
    failRow = true;
    const broken = await call(article());
    assert.equal(broken.code, 502);
    assert.ok(!JSON.stringify(broken.body).includes('secret detail'));
    failRow = false;
    assert.equal((await call(article())).code, 201);
    assert.equal(Object.keys(files).length, 1);
});

test('nothing works without the token or the keys', async () => {
    assert.equal((await call(article(), { token: '' })).code, 401);
    assert.equal((await call(article(), { token: `${TOKEN}x` })).code, 401);
    assert.equal((await call(null, { method: 'GET' })).code, 405);
    process.env.NEWS_API_TOKEN = 'short';
    assert.equal((await call(article(), { token: 'short' })).code, 503);
    for (const name of Object.keys(ENV)) {
        Object.assign(process.env, ENV);
        delete process.env[name];
        assert.equal((await call(article())).code, 503, name);
    }
    assert.deepEqual(calls, []);
});

test('only VERCEL_ENV=production works, and it is checked before the keys are read', async () => {
    const realEnv = process.env;
    try {
        for (const value of [undefined, '', 'preview', 'development', 'Production', 'production ']) {
            const read = [];
            process.env = new Proxy(
                { ...ENV, VERCEL_ENV: value },
                { get: (env, name) => (read.push(name), env[name]) },
            );
            assert.equal((await call(article())).code, 503, String(value));
            assert.deepEqual(read, ['VERCEL_ENV'], String(value));
        }
    } finally {
        process.env = realEnv;
    }
    assert.deepEqual(calls, []);
});

test('bad input is refused before anything is written', async () => {
    const bad = [
        null,
        [],
        { requestId: 'a b' },
        { title: ' ' },
        { title: '!!!' },
        { publicationDate: '2026-02-31' },
        { publicationDate: undefined },
        { minRead: 'three' },
        { isPublished: 'true' },
        { contentBlocks: [] },
        { contentBlocks: [{ type: 'html', value: 'x' }] },
        { contentBlocks: [{ type: 'link', label: 'x', url: 'javascript:alert(1)' }] },
        { category: 'Other' },
        { trendingTopics: ['Other'] },
        { rowId: 'old' },
        { coverBase64: '' },
        { coverBase64: '%%%%' },
        { coverBase64: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>').toString('base64') },
        { coverBase64: Buffer.concat([JPEG, Buffer.alloc(3_000_000)]).toString('base64') },
    ];
    for (const change of bad) {
        const body = change && !Array.isArray(change) ? article(change) : change;
        const res = await call(body);
        assert.equal(res.code, 400, JSON.stringify(change)?.slice(0, 80));
    }
    assert.ok(calls.every((line) => line.startsWith('GET ')));
    assert.equal(rows.length, 1);
});

test('the function has no way to change or delete', () => {
    const source = readFileSync(new URL('../api/create-news.js', import.meta.url), 'utf8');
    assert.doesNotMatch(source, /\.(update|delete|upsert|increment|decrement)[A-Z]\w*\(/);
});

test('the address is built exactly as in the admin', async () => {
    const source = readFileSync(new URL('../src/utils/helpers.jsx', import.meta.url), 'utf8');
    const site = await import(`data:text/javascript,${encodeURIComponent(source)}`);
    for (const title of [article().title, '  A — B: “C” & D’s  ', 'Łódź 2026 - x_y', 'A--B']) {
        assert.equal(generateSlug(title), site.generateSlug(title));
    }
});
